-- Foque · 0013 · Pontos de Foco de amigos (no lugar das reações "Força!")
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0004_foco_ativo.sql, 0005_loja_e_moedas.sql, 0011_amizades.sql e 0012_reacoes_forca.sql.
-- Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/banquisa-do-foco.md.
--
-- Regras:
-- - Quem está focando pode dar +1 Ponto de Foco para um amigo que também está focando.
-- - Uma vez por amigo a cada sessão de foco dele.
-- - Quem recebe só ganha o ponto se CONCLUIR aquele foco; ele soma à recompensa final
--   (e, como todo ponto, vale também 1 moeda).

-- ---------------------------------------------------------------------------
-- Sai a "Força!" (0012): só tinha dados de teste.
-- ---------------------------------------------------------------------------
drop function if exists public.mandar_forca(uuid);
drop function if exists public.receber_forcas();
drop table if exists public.reacoes_foco;

-- ---------------------------------------------------------------------------
-- O foco ativo passa a guardar o id da sessão (o mesmo que o app manda para
-- registrar_sessao). É ele que liga o ponto recebido ao foco que será concluído.
-- ---------------------------------------------------------------------------
alter table public.focos_ativos add column if not exists sessao_id uuid;

drop function if exists public.iniciar_foco(text, integer);
create or replace function public.iniciar_foco(
  p_tarefa text,
  p_duracao_minutos integer,
  p_sessao_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_tarefa text := trim(p_tarefa);
  v_agora timestamptz := now();
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  -- Validações (errcode 22023 = dado inválido).
  if v_tarefa is null or char_length(v_tarefa) not between 1 and 60 then
    raise exception 'Tarefa inválida' using errcode = '22023';
  end if;
  if p_duracao_minutos is null or p_duracao_minutos not between 1 and 240 then
    raise exception 'Duração inválida' using errcode = '22023';
  end if;

  insert into public.focos_ativos (user_id, tarefa, duracao_minutos, inicio, fim_previsto, atualizado_em, sessao_id)
  values (
    uid,
    v_tarefa,
    p_duracao_minutos,
    v_agora,
    v_agora + make_interval(mins => p_duracao_minutos),
    v_agora,
    p_sessao_id
  )
  on conflict (user_id) do update
  set tarefa = excluded.tarefa,
      duracao_minutos = excluded.duracao_minutos,
      inicio = excluded.inicio,
      fim_previsto = excluded.fim_previsto,
      atualizado_em = excluded.atualizado_em,
      sessao_id = excluded.sessao_id;
end;
$$;

revoke execute on function public.iniciar_foco(text, integer, uuid) from public, anon;
grant execute on function public.iniciar_foco(text, integer, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Pontos dados entre amigos. Um por amigo a cada sessão de quem recebe.
-- ---------------------------------------------------------------------------
create table if not exists public.pontos_de_amigos (
  id uuid primary key default gen_random_uuid(),
  remetente_id uuid not null references public.profiles (id) on delete cascade,
  destinatario_id uuid not null references public.profiles (id) on delete cascade,
  -- Sessão de foco de quem recebe (focos_ativos.sessao_id = focus_sessions.id quando registrada).
  sessao_id uuid not null,
  criado_em timestamptz not null default now(),
  -- Quem recebeu já viu o aviso na tela do foco.
  visto boolean not null default false,
  -- Já somado aos pontos de quem recebeu (só acontece se o foco for concluído).
  creditado boolean not null default false,
  constraint pontos_de_amigos_um_por_sessao unique (remetente_id, destinatario_id, sessao_id),
  check (remetente_id <> destinatario_id)
);

create index if not exists pontos_de_amigos_sessao_idx
  on public.pontos_de_amigos (destinatario_id, sessao_id);

alter table public.pontos_de_amigos enable row level security;

-- Cada um vê os pontos que deu e os que recebeu.
drop policy if exists "Ver pontos que dei ou recebi" on public.pontos_de_amigos;
create policy "Ver pontos que dei ou recebi"
  on public.pontos_de_amigos for select
  to authenticated
  using (
    remetente_id = (select auth.uid())
    or destinatario_id = (select auth.uid())
  );

-- Sem política de escrita: só as funções abaixo alteram a tabela.
revoke all on public.pontos_de_amigos from anon;
revoke insert, update, delete on public.pontos_de_amigos from authenticated;
grant select on public.pontos_de_amigos to authenticated;

-- ---------------------------------------------------------------------------
-- Dar +1 Ponto de Foco para um amigo. Os dois precisam estar focando agora.
-- Devolve 'enviado' ou 'repetido' (já tinha dado nesta sessão dele).
-- Erros: 42501 não são amigos; 22023 quem recebe não está focando;
--        P0001 quem dá não está focando; P0002 o app de quem recebe é antigo.
-- ---------------------------------------------------------------------------
create or replace function public.enviar_ponto(p_destinatario uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_sessao uuid;
  v_focando boolean;
  v_linhas integer;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if p_destinatario is null or p_destinatario = uid then
    raise exception 'Envio inválido' using errcode = '22023';
  end if;
  if not public.sao_amigos(uid, p_destinatario) then
    raise exception 'Só entre amigos' using errcode = '42501';
  end if;

  -- Quem dá também precisa estar focando.
  select exists (
    select 1 from public.focos_ativos f
    where f.user_id = uid and f.fim_previsto > now()
  ) into v_focando;
  if not v_focando then
    raise exception 'Você não está focando' using errcode = 'P0001';
  end if;

  select f.sessao_id into v_sessao
  from public.focos_ativos f
  where f.user_id = p_destinatario and f.fim_previsto > now();
  if not found then
    raise exception 'Não está focando agora' using errcode = '22023';
  end if;
  if v_sessao is null then
    raise exception 'O app de quem recebe precisa ser atualizado' using errcode = 'P0002';
  end if;

  insert into public.pontos_de_amigos (remetente_id, destinatario_id, sessao_id)
  values (uid, p_destinatario, v_sessao)
  on conflict on constraint pontos_de_amigos_um_por_sessao do nothing;
  get diagnostics v_linhas = row_count;

  return case when v_linhas > 0 then 'enviado' else 'repetido' end;
end;
$$;

revoke execute on function public.enviar_ponto(uuid) from public, anon;
grant execute on function public.enviar_ponto(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Pontos novos recebidos no foco atual de quem chama, do primeiro ao último,
-- com o @ e a aparência de quem deu. Marca todos os não vistos como vistos.
-- ---------------------------------------------------------------------------
create or replace function public.receber_pontos()
returns table (id uuid, username text, aparencia text, criado_em timestamptz)
language sql
volatile
security definer
set search_path = ''
as $$
  with marcados as (
    update public.pontos_de_amigos r
    set visto = true
    where r.destinatario_id = (select auth.uid())
      and not r.visto
    returning r.id, r.remetente_id, r.sessao_id, r.criado_em
  )
  select m.id, p.username, p.aparencia, m.criado_em
  from marcados m
  join public.profiles p on p.id = m.remetente_id
  join public.focos_ativos f
    on f.user_id = (select auth.uid())
   and f.sessao_id = m.sessao_id
   and f.fim_previsto > now()
  order by m.criado_em;
$$;

revoke execute on function public.receber_pontos() from public, anon;
grant execute on function public.receber_pontos() to authenticated;

-- ---------------------------------------------------------------------------
-- registrar_sessao (da 0005): mesmo comportamento. Numa sessão CONCLUÍDA, soma
-- também os pontos dados pelos amigos nela (1 cada), e marca como creditados.
-- Cada ponto continua valendo 1 moeda.
-- ---------------------------------------------------------------------------
create or replace function public.registrar_sessao(
  p_id uuid,
  p_tarefa text,
  p_duracao_minutos integer,
  p_inicio timestamptz,
  p_fim timestamptz,
  p_status text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_pontos integer := 0;
  v_de_amigos integer := 0;
  v_existente integer;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  -- Apaga o status de foco, mas só o de um foco que começou até o fim desta sessão.
  -- Uma sessão antiga, enviada pela fila offline, não apaga o status do foco atual.
  -- Fica antes do retorno abaixo para valer também no reenvio da mesma sessão.
  -- Se a sessão for inválida, a exceção desfaz este delete junto com o resto.
  delete from public.focos_ativos
  where user_id = uid and inicio <= p_fim;

  -- Mesma sessão enviada de novo: devolve o que já foi registrado.
  select pontos into v_existente
  from public.focus_sessions
  where id = p_id and user_id = uid;
  if found then
    return v_existente;
  end if;

  -- Validações (errcode 22023 = dado inválido; o app descarta e não reenvia).
  if p_status not in ('concluida', 'cancelada') then
    raise exception 'Status inválido' using errcode = '22023';
  end if;
  if p_duracao_minutos not between 1 and 240 then
    raise exception 'Duração inválida' using errcode = '22023';
  end if;
  if p_fim < p_inicio or p_fim > now() + interval '5 minutes' then
    raise exception 'Horário inválido' using errcode = '22023';
  end if;
  -- A fila offline guarda sessões por até 48 horas.
  if p_inicio < now() - interval '48 hours' then
    raise exception 'Sessão antiga demais' using errcode = '22023';
  end if;

  if p_status = 'concluida' then
    -- O tempo decorrido precisa cobrir a duração (5 s de tolerância).
    if p_fim - p_inicio < make_interval(mins => p_duracao_minutos) - interval '5 seconds' then
      raise exception 'Sessão mais curta que a duração' using errcode = '22023';
    end if;
    -- Não pode haver duas sessões concluídas ao mesmo tempo.
    if exists (
      select 1 from public.focus_sessions s
      where s.user_id = uid
        and s.status = 'concluida'
        and tstzrange(s.inicio, s.fim) && tstzrange(p_inicio, p_fim)
    ) then
      raise exception 'Sessão sobreposta a outra' using errcode = '22023';
    end if;

    -- Pontos de Foco que os amigos deram nesta sessão: só valem porque ela foi concluída.
    with creditados as (
      update public.pontos_de_amigos
      set creditado = true
      where destinatario_id = uid
        and sessao_id = p_id
        and not creditado
      returning 1
    )
    select count(*) into v_de_amigos from creditados;

    -- Regra: 1 ponto por minuto completo, mais 1 por amigo que deu ponto.
    v_pontos := p_duracao_minutos + v_de_amigos;
  end if;

  insert into public.focus_sessions (id, user_id, tarefa, duracao_minutos, inicio, fim, status, pontos)
  values (p_id, uid, left(trim(p_tarefa), 60), p_duracao_minutos, p_inicio, p_fim, p_status, v_pontos);

  if v_pontos > 0 then
    update public.progress
    set pontos_totais = pontos_totais + v_pontos,
        updated_at = now()
    where user_id = uid;

    -- 1 moeda por ponto. Cria a carteira se ainda não existir.
    insert into public.carteiras (user_id, moedas) values (uid, v_pontos)
    on conflict (user_id) do update
    set moedas = public.carteiras.moedas + excluded.moedas,
        updated_at = now();
  end if;

  return v_pontos;
end;
$$;

revoke execute on function public.registrar_sessao(uuid, text, integer, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.registrar_sessao(uuid, text, integer, timestamptz, timestamptz, text) to authenticated;

-- Faz a API (PostgREST) enxergar as mudanças na hora.
notify pgrst, 'reload schema';

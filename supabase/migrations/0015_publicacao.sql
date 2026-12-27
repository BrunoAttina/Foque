-- Foque · 0015 · Preparação para a loja: excluir a conta e correções de segurança
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0011_amizades.sql, 0013_pontos_de_amigos.sql e 0014_tutorial.sql.
-- Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/publicacao.md, itens 4 e 5.
--
-- 1. excluir_minha_conta: apaga a conta e tudo o que é dela.
-- 2. registrar_sessao: confere o tempo pelo relógio do servidor e limita os pontos por dia.
-- 3. pedir_amizade: limite de pedidos por dia.
-- 4. sao_amigos: só responde sobre a própria conta.

-- ---------------------------------------------------------------------------
-- 1. Excluir a conta. p_username é o @ digitado na confirmação (22023 se não bater).
-- Todas as tabelas com dados da pessoa apontam para profiles com "on delete cascade",
-- e profiles aponta para auth.users: apagar o usuário apaga o resto.
-- ---------------------------------------------------------------------------
create or replace function public.excluir_minha_conta(p_username text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = uid and username = lower(trim(p_username))
  ) then
    raise exception 'O @ não confere' using errcode = '22023';
  end if;

  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.excluir_minha_conta(text) from public, anon;
grant execute on function public.excluir_minha_conta(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Início de cada foco, pelo relógio do servidor.
-- Não dá para usar focos_ativos: o app apaga aquele status assim que o foco termina,
-- antes de registrar a sessão. Interna: o app não lê nem escreve.
-- ---------------------------------------------------------------------------
create table if not exists public.inicios_de_foco (
  user_id uuid not null references public.profiles (id) on delete cascade,
  sessao_id uuid not null,
  inicio timestamptz not null default now(),
  primary key (user_id, sessao_id)
);

alter table public.inicios_de_foco enable row level security;
revoke all on public.inicios_de_foco from anon, authenticated;

-- iniciar_foco (da 0013): mesmo comportamento, e guarda o início da sessão.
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

  -- Sessões de mais de 48 h não são mais aceitas: o início delas não serve para nada.
  delete from public.inicios_de_foco
  where user_id = uid and inicio < v_agora - interval '3 days';

  if p_sessao_id is not null then
    insert into public.inicios_de_foco (user_id, sessao_id, inicio)
    values (uid, p_sessao_id, v_agora)
    on conflict (user_id, sessao_id) do nothing;
  end if;
end;
$$;

revoke execute on function public.iniciar_foco(text, integer, uuid) from public, anon;
grant execute on function public.iniciar_foco(text, integer, uuid) to authenticated;

-- registrar_sessao (da 0013): mesmo comportamento, mais duas proteções numa sessão CONCLUÍDA:
-- - iniciada com internet: a duração precisa ter passado no relógio do servidor. Se ainda não
--   passou, o erro é P0001 (temporário): o app mantém a sessão na fila e envia de novo depois.
--   Isso protege quem demorou a conseguir avisar o servidor do início.
-- - no máximo 12 h de foco valendo pontos por dia (horário de Brasília, pelo fim da sessão).
--   O que passar disso entra no histórico sem pontos.
-- Foco feito sem internet não tem início no servidor e continua valendo pontos.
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
  c_minutos_por_dia constant integer := 720;
  uid uuid := auth.uid();
  v_pontos integer := 0;
  v_de_amigos integer := 0;
  v_existente integer;
  v_inicio_servidor timestamptz;
  v_dia date;
  v_minutos_do_dia integer;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  -- Uma sessão por vez para cada pessoa: envios ao mesmo tempo não escapam
  -- da conferência de sobreposição nem do limite do dia.
  perform 1 from public.progress where user_id = uid for update;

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
  if p_status is null or p_status not in ('concluida', 'cancelada') then
    raise exception 'Status inválido' using errcode = '22023';
  end if;
  if p_duracao_minutos is null or p_duracao_minutos not between 1 and 240 then
    raise exception 'Duração inválida' using errcode = '22023';
  end if;
  if p_inicio is null or p_fim is null or p_fim < p_inicio or p_fim > now() + interval '5 minutes' then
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

    -- Iniciada com internet: a duração também precisa ter passado no servidor.
    select i.inicio into v_inicio_servidor
    from public.inicios_de_foco i
    where i.user_id = uid and i.sessao_id = p_id;
    if found and now() < v_inicio_servidor + make_interval(mins => p_duracao_minutos) - interval '5 seconds' then
      raise exception 'O foco ainda não terminou' using errcode = 'P0001';
    end if;

    -- Minutos já concluídos no mesmo dia.
    v_dia := (p_fim at time zone 'America/Sao_Paulo')::date;
    select coalesce(sum(s.duracao_minutos), 0) into v_minutos_do_dia
    from public.focus_sessions s
    where s.user_id = uid
      and s.status = 'concluida'
      and (s.fim at time zone 'America/Sao_Paulo')::date = v_dia;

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

    -- Regra: 1 ponto por minuto completo (até o limite do dia), mais 1 por amigo que deu ponto.
    v_pontos := least(p_duracao_minutos, greatest(0, c_minutos_por_dia - v_minutos_do_dia)) + v_de_amigos;
  end if;

  insert into public.focus_sessions (id, user_id, tarefa, duracao_minutos, inicio, fim, status, pontos)
  values (p_id, uid, left(trim(p_tarefa), 60), p_duracao_minutos, p_inicio, p_fim, p_status, v_pontos);

  delete from public.inicios_de_foco where user_id = uid and sessao_id = p_id;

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

-- ---------------------------------------------------------------------------
-- 3. Limite de pedidos de amizade: 30 a cada 24 horas.
-- Conta numa tabela própria porque cancelar um pedido apaga a linha dele em amizades.
-- Interna: o app não lê nem escreve.
-- ---------------------------------------------------------------------------
create table if not exists public.pedidos_de_amizade_feitos (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  criado_em timestamptz not null default now()
);

create index if not exists pedidos_de_amizade_feitos_idx
  on public.pedidos_de_amizade_feitos (user_id, criado_em);

alter table public.pedidos_de_amizade_feitos enable row level security;
revoke all on public.pedidos_de_amizade_feitos from anon, authenticated;

-- pedir_amizade (da 0011): mesmo comportamento, com o limite.
-- Erro novo: P0001 passou do limite de pedidos.
create or replace function public.pedir_amizade(p_destinatario uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_pedidos_por_dia constant integer := 30;
  uid uuid := auth.uid();
  v_pedido uuid;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if p_destinatario is null or p_destinatario = uid then
    raise exception 'Pedido inválido' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_destinatario) then
    raise exception 'Pessoa não encontrada' using errcode = '22023';
  end if;

  if public.sao_amigos(uid, p_destinatario) then
    raise exception 'Já são amigos' using errcode = '23505';
  end if;
  if exists (
    select 1 from public.amizades
    where solicitante_id = uid and destinatario_id = p_destinatario and status = 'pendente'
  ) then
    raise exception 'Pedido já enviado' using errcode = '23505';
  end if;

  -- O outro já tinha pedido: aceita o pedido dele e os dois viram amigos.
  select id into v_pedido
  from public.amizades
  where solicitante_id = p_destinatario and destinatario_id = uid and status = 'pendente'
  for update;
  if found then
    update public.amizades
    set status = 'aceita', respondida_em = now(), resposta_vista = false
    where id = v_pedido;
    return 'aceita';
  end if;

  -- Trava a linha da pessoa: pedidos ao mesmo tempo não escapam do limite.
  perform 1 from public.progress where user_id = uid for update;
  delete from public.pedidos_de_amizade_feitos
  where user_id = uid and criado_em < now() - interval '24 hours';
  if (select count(*) from public.pedidos_de_amizade_feitos where user_id = uid) >= c_pedidos_por_dia then
    raise exception 'Muitos pedidos de amizade' using errcode = 'P0001';
  end if;
  insert into public.pedidos_de_amizade_feitos (user_id) values (uid);

  insert into public.amizades (solicitante_id, destinatario_id) values (uid, p_destinatario);
  return 'pendente';
end;
$$;

revoke execute on function public.pedir_amizade(uuid) from public, anon;
grant execute on function public.pedir_amizade(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. sao_amigos (da 0011): só responde quando quem pergunta é uma das duas pessoas.
-- Antes, qualquer conta podia descobrir se duas outras eram amigas.
-- As regras de acesso e as funções do app sempre perguntam sobre quem está logado.
-- ---------------------------------------------------------------------------
create or replace function public.sao_amigos(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.uid()) in (p_a, p_b), false) and exists (
    select 1 from public.amizades a
    where a.status = 'aceita'
      and ((a.solicitante_id = p_a and a.destinatario_id = p_b)
        or (a.solicitante_id = p_b and a.destinatario_id = p_a))
  );
$$;

revoke execute on function public.sao_amigos(uuid, uuid) from public, anon;
grant execute on function public.sao_amigos(uuid, uuid) to authenticated;

-- Faz a API (PostgREST) enxergar as mudanças na hora.
notify pgrst, 'reload schema';

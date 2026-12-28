-- Foque · 0019 · Notificações de amigos (com o app fechado)
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0004, 0011, 0013 e 0016. Pode rodar mais de uma vez sem erro.
-- Depois, siga Documentacao/notificacoes.md: criar a função enviar-avisos e informar o endereço
-- com  select privado.definir_endereco_push('https://SEU-PROJETO.supabase.co');
-- Sem esses passos nada quebra: os avisos só não saem.
--
-- Caminho de um aviso: o gatilho põe o aviso na fila (privado.avisos_push) e chama a função
-- enviar-avisos, que busca a fila com pegar_avisos_push() e envia pelo Firebase.
-- A chamada não leva dados nem segredo: quem chamar de fora só faz a fila andar mais cedo.
--
-- Limites, por pessoa que recebe:
-- - amigo focando: 2 a cada 24 h, com 4 h entre eles, das 8h às 22h dela, e nunca enquanto ela foca;
-- - pedido de amizade: 5 a cada 24 h, e 1 por pessoa que pede;
-- - pedido aceito: 5 a cada 24 h.

create extension if not exists pg_net with schema extensions;

begin;

-- ---------------------------------------------------------------------------
-- Aparelhos que recebem notificações. Só pelas funções abaixo.
-- ---------------------------------------------------------------------------
create table if not exists public.aparelhos (
  -- Endereço do aparelho no Firebase.
  token text primary key check (char_length(token) between 20 and 4096),
  user_id uuid not null references public.profiles (id) on delete cascade,
  avisa_amizades boolean not null default true,
  avisa_focos boolean not null default true,
  -- Diferença para o UTC, em minutos (Brasília = -180): para não avisar à noite.
  fuso_minutos integer not null default -180 check (fuso_minutos between -840 and 840),
  atualizado_em timestamptz not null default now()
);

create index if not exists aparelhos_user_idx on public.aparelhos (user_id);

alter table public.aparelhos enable row level security;
revoke all on public.aparelhos from anon, authenticated;

-- Guarda ou atualiza este aparelho. Se era de outra conta, passa a ser só desta.
create or replace function public.registrar_aparelho(
  p_token text,
  p_amizades boolean,
  p_focos boolean,
  p_fuso_minutos integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_aparelhos constant integer := 5;
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if p_token is null or char_length(p_token) not between 20 and 4096 then
    raise exception 'Aparelho inválido' using errcode = '22023';
  end if;

  insert into public.aparelhos (token, user_id, avisa_amizades, avisa_focos, fuso_minutos, atualizado_em)
  values (
    p_token,
    uid,
    coalesce(p_amizades, true),
    coalesce(p_focos, true),
    greatest(-840, least(840, coalesce(p_fuso_minutos, -180))),
    clock_timestamp()
  )
  on conflict (token) do update
  set user_id = excluded.user_id,
      avisa_amizades = excluded.avisa_amizades,
      avisa_focos = excluded.avisa_focos,
      fuso_minutos = excluded.fuso_minutos,
      atualizado_em = excluded.atualizado_em;

  -- Fica só com os aparelhos usados por último.
  delete from public.aparelhos
  where user_id = uid
    and token not in (
      select a.token from public.aparelhos a
      where a.user_id = uid
      order by a.atualizado_em desc
      limit c_aparelhos
    );
end;
$$;

revoke execute on function public.registrar_aparelho(text, boolean, boolean, integer) from public, anon;
grant execute on function public.registrar_aparelho(text, boolean, boolean, integer) to authenticated;

-- Ao sair da conta: este aparelho para de receber.
create or replace function public.remover_aparelho(p_token text)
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
  delete from public.aparelhos where token = p_token and user_id = uid;
end;
$$;

revoke execute on function public.remover_aparelho(text) from public, anon;
grant execute on function public.remover_aparelho(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Fila de avisos. Também serve para contar os limites.
-- ---------------------------------------------------------------------------
create table if not exists privado.avisos_push (
  id bigint generated always as identity primary key,
  -- Quem recebe.
  user_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('pedido', 'aceite', 'focando')),
  -- Quem causou: o amigo que focou, pediu ou aceitou.
  autor_id uuid references public.profiles (id) on delete cascade,
  titulo text not null,
  texto text not null,
  criado_em timestamptz not null default now(),
  enviado_em timestamptz
);

create index if not exists avisos_push_user_idx on privado.avisos_push (user_id, tipo, criado_em);
create index if not exists avisos_push_fila_idx on privado.avisos_push (criado_em) where enviado_em is null;

alter table privado.avisos_push enable row level security;
revoke all on privado.avisos_push from public, anon, authenticated;

-- Endereço do projeto. Fica no banco para não ir para o repositório.
create table if not exists privado.endereco_push (
  unica boolean primary key default true check (unica),
  url text not null
);

alter table privado.endereco_push enable row level security;
revoke all on privado.endereco_push from public, anon, authenticated;

create or replace function privado.definir_endereco_push(p_url text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_url !~ '^https://[a-z0-9]+\.supabase\.co/?$' then
    raise exception 'Use o endereço do projeto, como https://abc.supabase.co';
  end if;
  insert into privado.endereco_push (url) values (rtrim(p_url, '/'))
  on conflict (unica) do update set url = excluded.url;
end;
$$;

revoke execute on function privado.definir_endereco_push(text) from public, anon, authenticated;

-- Chama a função enviar-avisos. O pedido sai depois que a transação termina, sem segurar o app.
create or replace function privado.chamar_envio()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
begin
  select url into v_url from privado.endereco_push;
  if v_url is null then
    return;
  end if;
  perform net.http_post(url := v_url || '/functions/v1/enviar-avisos', body := '{}'::jsonb);
end;
$$;

revoke execute on function privado.chamar_envio() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Amizades: pedido recebido e pedido aceito. A recusa só aparece no sino.
-- ---------------------------------------------------------------------------
create or replace function privado.avisar_amizade()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_por_dia constant integer := 5;
  v_tipo text;
  v_recebe uuid;
  v_autor uuid;
  v_nome text;
begin
  -- Um problema no aviso nunca pode impedir o pedido de amizade.
  begin
    if new.status = 'pendente' and tg_op = 'INSERT' then
      v_tipo := 'pedido';
      v_recebe := new.destinatario_id;
      v_autor := new.solicitante_id;
    elsif new.status = 'aceita' and tg_op = 'UPDATE' and old.status is distinct from 'aceita' then
      v_tipo := 'aceite';
      v_recebe := new.solicitante_id;
      v_autor := new.destinatario_id;
    else
      return new;
    end if;

    select username into v_nome from public.profiles where id = v_autor;
    if v_nome is null
      or not exists (select 1 from public.aparelhos where user_id = v_recebe and avisa_amizades)
      or (
        select count(*) from privado.avisos_push
        where user_id = v_recebe and tipo = v_tipo and criado_em > now() - interval '24 hours'
      ) >= c_por_dia
      -- Pedir, cancelar e pedir de novo não avisa outra vez.
      or exists (
        select 1 from privado.avisos_push
        where user_id = v_recebe and tipo = v_tipo and autor_id = v_autor
          and criado_em > now() - interval '24 hours'
      )
    then
      return new;
    end if;

    insert into privado.avisos_push (user_id, tipo, autor_id, titulo, texto)
    values (
      v_recebe,
      v_tipo,
      v_autor,
      case when v_tipo = 'pedido' then 'Pedido de amizade' else 'Vocês agora são amigos!' end,
      case
        when v_tipo = 'pedido' then '@' || v_nome || ' quer ser seu amigo no Foque.'
        else '@' || v_nome || ' aceitou seu pedido. Bora focar em bando? 🐟'
      end
    );
    perform privado.chamar_envio();
  exception when others then
    raise warning 'avisar_amizade: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke execute on function privado.avisar_amizade() from public, anon, authenticated;

drop trigger if exists avisar_amizade on public.amizades;
create trigger avisar_amizade
  after insert or update of status on public.amizades
  for each row execute function privado.avisar_amizade();

-- ---------------------------------------------------------------------------
-- Amigo focando. Vários amigos ao mesmo tempo viram um aviso só. O nome do foco não vai no aviso.
-- ---------------------------------------------------------------------------
create or replace function privado.avisar_foco()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_por_dia constant integer := 2;
  c_intervalo constant interval := '4 hours';
  c_hora_inicio constant integer := 8;
  c_hora_fim constant integer := 22;
  v_nome text;
  v_recebe uuid;
  v_outros integer;
  v_criou boolean := false;
begin
  -- Só um foco novo avisa, não uma atualização do mesmo foco.
  if tg_op = 'UPDATE' and new.inicio is not distinct from old.inicio then
    return new;
  end if;

  -- Um problema no aviso nunca pode impedir o foco de começar.
  begin
    select username into v_nome from public.profiles where id = new.user_id;
    if v_nome is null then
      return new;
    end if;

    for v_recebe in
      select distinct a.user_id
      from public.amizades am
      join public.aparelhos a
        on a.user_id = case when am.solicitante_id = new.user_id then am.destinatario_id else am.solicitante_id end
      where am.status = 'aceita'
        and new.user_id in (am.solicitante_id, am.destinatario_id)
        and a.avisa_focos
        and extract(hour from (now() at time zone 'UTC') + make_interval(mins => a.fuso_minutos)) >= c_hora_inicio
        and extract(hour from (now() at time zone 'UTC') + make_interval(mins => a.fuso_minutos)) < c_hora_fim
        and not exists (
          select 1 from public.focos_ativos f where f.user_id = a.user_id and f.fim_previsto > now()
        )
    loop
      -- Dois amigos começando juntos: o segundo desiste, em vez de passar do limite.
      if not pg_try_advisory_xact_lock(hashtextextended('foque-aviso-' || v_recebe::text, 0)) then
        continue;
      end if;
      if exists (
        select 1 from privado.avisos_push
        where user_id = v_recebe and tipo = 'focando' and criado_em > now() - c_intervalo
      ) or (
        select count(*) from privado.avisos_push
        where user_id = v_recebe and tipo = 'focando' and criado_em > now() - interval '24 hours'
      ) >= c_por_dia then
        continue;
      end if;

      -- Direto na tabela: sao_amigos() só responde sobre amizades de quem está logado.
      select count(*) into v_outros
      from public.focos_ativos f
      where f.user_id not in (new.user_id, v_recebe)
        and f.fim_previsto > now()
        and exists (
          select 1 from public.amizades am
          where am.status = 'aceita'
            and ((am.solicitante_id = f.user_id and am.destinatario_id = v_recebe)
              or (am.solicitante_id = v_recebe and am.destinatario_id = f.user_id))
        );

      insert into privado.avisos_push (user_id, tipo, autor_id, titulo, texto)
      values (
        v_recebe,
        'focando',
        new.user_id,
        case
          when v_outros = 0 then '@' || v_nome || ' começou a focar'
          when v_outros = 1 then '@' || v_nome || ' e mais 1 amigo estão focando'
          else '@' || v_nome || ' e mais ' || v_outros || ' amigos estão focando'
        end,
        'Tem lugar na banquisa. Bora focar junto? 🧊'
      );
      v_criou := true;
    end loop;

    if v_criou then
      perform privado.chamar_envio();
    end if;
  exception when others then
    raise warning 'avisar_foco: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke execute on function privado.avisar_foco() from public, anon, authenticated;

drop trigger if exists avisar_foco on public.focos_ativos;
create trigger avisar_foco
  after insert or update on public.focos_ativos
  for each row execute function privado.avisar_foco();

-- ---------------------------------------------------------------------------
-- Para a função enviar-avisos (service_role). O app não consegue chamar.
-- ---------------------------------------------------------------------------
create or replace function public.pegar_avisos_push()
returns table (token text, tipo text, titulo text, texto text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Já não contam para nenhum limite.
  delete from privado.avisos_push where criado_em < now() - interval '2 days';

  return query
  with fila as (
    select p.id from privado.avisos_push p
    where p.enviado_em is null
    order by p.id
    limit 200
    for update skip locked
  ),
  marcados as (
    -- Marca antes de enviar: melhor perder um aviso do que mandar duas vezes.
    update privado.avisos_push p
    set enviado_em = now()
    from fila
    where p.id = fila.id
    returning p.user_id, p.tipo, p.titulo, p.texto, p.criado_em
  )
  select a.token, m.tipo, m.titulo, m.texto
  from marcados m
  join public.aparelhos a on a.user_id = m.user_id
  -- Aviso velho não serve: o amigo já pode ter terminado o foco.
  where case
    when m.tipo = 'focando' then a.avisa_focos and m.criado_em > now() - interval '5 minutes'
    else a.avisa_amizades and m.criado_em > now() - interval '12 hours'
  end;
end;
$$;

revoke execute on function public.pegar_avisos_push() from public, anon, authenticated;
grant execute on function public.pegar_avisos_push() to service_role;

-- O Firebase respondeu que o aparelho não existe mais (app desinstalado).
create or replace function public.esquecer_aparelho(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.aparelhos where token = p_token;
$$;

revoke execute on function public.esquecer_aparelho(text) from public, anon, authenticated;
grant execute on function public.esquecer_aparelho(text) to service_role;

commit;

-- Faz a API (PostgREST) enxergar as mudanças na hora.
notify pgrst, 'reload schema';

-- Foque · 0011 · Amizades (pedir, aceitar ou recusar) no lugar de seguir
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0001 e 0004. Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/amizades.md.
--
-- - Uma linha por pedido. Amigos = existe uma linha "aceita" entre os dois, em qualquer direção.
-- - Ninguém escreve direto na tabela: tudo passa pelas funções abaixo.
-- - Pontos (progress) e "Focando agora" (focos_ativos) passam a ser liberados para amigos.
-- - Quem se seguia nos dois sentidos vira amigo; quem seguia sem volta vira pedido pendente.
-- - A tabela follows fica sem uso (o APK antigo ainda a usa) e será apagada depois.

-- ---------------------------------------------------------------------------
-- Tabela de pedidos de amizade
-- ---------------------------------------------------------------------------
create table if not exists public.amizades (
  id uuid primary key default gen_random_uuid(),
  solicitante_id uuid not null references public.profiles (id) on delete cascade,
  destinatario_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente', 'aceita', 'recusada')),
  criada_em timestamptz not null default now(),
  respondida_em timestamptz,
  -- false até quem pediu ver a resposta (aceita ou recusada) nas notificações.
  resposta_vista boolean not null default false,
  check (solicitante_id <> destinatario_id)
);

-- Um pedido pendente ou uma amizade por par de pessoas, em qualquer direção.
-- Recusas antigas não contam: depois de uma recusa, dá para pedir de novo.
create unique index if not exists amizades_um_vinculo_por_par
  on public.amizades (least(solicitante_id, destinatario_id), greatest(solicitante_id, destinatario_id))
  where status in ('pendente', 'aceita');

create index if not exists amizades_destinatario_idx on public.amizades (destinatario_id, status);
create index if not exists amizades_solicitante_idx on public.amizades (solicitante_id, status);

alter table public.amizades enable row level security;

drop policy if exists "Ver os próprios pedidos de amizade" on public.amizades;
create policy "Ver os próprios pedidos de amizade"
  on public.amizades for select
  to authenticated
  using ((select auth.uid()) in (solicitante_id, destinatario_id));

revoke all on public.amizades from anon;
revoke insert, update, delete on public.amizades from authenticated;
grant select on public.amizades to authenticated;

-- ---------------------------------------------------------------------------
-- São amigos? Usada pelas regras de acesso (RLS) de progress e focos_ativos.
-- ---------------------------------------------------------------------------
create or replace function public.sao_amigos(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.amizades a
    where a.status = 'aceita'
      and ((a.solicitante_id = p_a and a.destinatario_id = p_b)
        or (a.solicitante_id = p_b and a.destinatario_id = p_a))
  );
$$;

revoke execute on function public.sao_amigos(uuid, uuid) from public, anon;
grant execute on function public.sao_amigos(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Pedir amizade. Devolve 'pendente' ou, se o outro já tinha pedido, 'aceita'.
-- Erros: 22023 pedido inválido (a si mesmo, pessoa inexistente); 23505 já são amigos
-- ou já existe pedido pendente seu para essa pessoa.
-- ---------------------------------------------------------------------------
create or replace function public.pedir_amizade(p_destinatario uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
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

  insert into public.amizades (solicitante_id, destinatario_id) values (uid, p_destinatario);
  return 'pendente';
end;
$$;

revoke execute on function public.pedir_amizade(uuid) from public, anon;
grant execute on function public.pedir_amizade(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Responder a um pedido recebido. Só o destinatário, só pedido pendente (22023 nos outros casos).
-- ---------------------------------------------------------------------------
create or replace function public.responder_amizade(p_pedido uuid, p_aceitar boolean)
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

  update public.amizades
  set status = case when p_aceitar then 'aceita' else 'recusada' end,
      respondida_em = now(),
      resposta_vista = false
  where id = p_pedido and destinatario_id = uid and status = 'pendente';

  if not found then
    raise exception 'Pedido não encontrado' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.responder_amizade(uuid, boolean) from public, anon;
grant execute on function public.responder_amizade(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Cancelar um pedido enviado que ainda não foi respondido.
-- ---------------------------------------------------------------------------
create or replace function public.cancelar_pedido_amizade(p_pedido uuid)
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

  delete from public.amizades
  where id = p_pedido and solicitante_id = uid and status = 'pendente';

  if not found then
    raise exception 'Pedido não encontrado' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.cancelar_pedido_amizade(uuid) from public, anon;
grant execute on function public.cancelar_pedido_amizade(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Desfazer uma amizade. A outra pessoa não é avisada.
-- ---------------------------------------------------------------------------
create or replace function public.desfazer_amizade(p_amigo uuid)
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

  delete from public.amizades
  where status = 'aceita'
    and ((solicitante_id = uid and destinatario_id = p_amigo)
      or (solicitante_id = p_amigo and destinatario_id = uid));
end;
$$;

revoke execute on function public.desfazer_amizade(uuid) from public, anon;
grant execute on function public.desfazer_amizade(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Quem pediu marca como vistas as respostas (aceitas ou recusadas).
-- ---------------------------------------------------------------------------
create or replace function public.marcar_respostas_vistas()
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

  update public.amizades
  set resposta_vista = true
  where solicitante_id = uid and status <> 'pendente' and not resposta_vista;
end;
$$;

revoke execute on function public.marcar_respostas_vistas() from public, anon;
grant execute on function public.marcar_respostas_vistas() to authenticated;

-- ---------------------------------------------------------------------------
-- Número do sino: pedidos recebidos esperando resposta + respostas novas aos pedidos enviados.
-- ---------------------------------------------------------------------------
create or replace function public.contar_notificacoes_amizade()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    (select count(*) from public.amizades
       where destinatario_id = auth.uid() and status = 'pendente')
    +
    (select count(*) from public.amizades
       where solicitante_id = auth.uid() and status <> 'pendente' and not resposta_vista)
  )::integer;
$$;

revoke execute on function public.contar_notificacoes_amizade() from public, anon;
grant execute on function public.contar_notificacoes_amizade() to authenticated;

-- ---------------------------------------------------------------------------
-- Regras de acesso: pontos e "Focando agora" passam de "quem segue" para "amigos".
-- ---------------------------------------------------------------------------
drop policy if exists "Ver o próprio progresso e o de quem sigo" on public.progress;
drop policy if exists "Ver o próprio progresso e o dos amigos" on public.progress;
create policy "Ver o próprio progresso e o dos amigos"
  on public.progress for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.sao_amigos((select auth.uid()), progress.user_id)
  );

drop policy if exists "Ver o próprio foco e o de quem sigo" on public.focos_ativos;
drop policy if exists "Ver o próprio foco e o dos amigos" on public.focos_ativos;
create policy "Ver o próprio foco e o dos amigos"
  on public.focos_ativos for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.sao_amigos((select auth.uid()), focos_ativos.user_id)
  );

-- ---------------------------------------------------------------------------
-- Migração de quem já se seguia. Rodar de novo não duplica (confere se o par já tem vínculo).
-- ---------------------------------------------------------------------------
-- Seguiam um ao outro: viram amigos (uma linha por par).
insert into public.amizades (solicitante_id, destinatario_id, status, criada_em, respondida_em, resposta_vista)
select f.follower_id, f.following_id, 'aceita', f.created_at, now(), true
from public.follows f
where f.follower_id < f.following_id
  and exists (
    select 1 from public.follows r
    where r.follower_id = f.following_id and r.following_id = f.follower_id
  )
  and not exists (
    select 1 from public.amizades a
    where least(a.solicitante_id, a.destinatario_id) = least(f.follower_id, f.following_id)
      and greatest(a.solicitante_id, a.destinatario_id) = greatest(f.follower_id, f.following_id)
  );

-- Seguia sem ser seguido de volta: vira pedido pendente de quem seguia.
insert into public.amizades (solicitante_id, destinatario_id, status, criada_em)
select f.follower_id, f.following_id, 'pendente', f.created_at
from public.follows f
where not exists (
    select 1 from public.follows r
    where r.follower_id = f.following_id and r.following_id = f.follower_id
  )
  and not exists (
    select 1 from public.amizades a
    where least(a.solicitante_id, a.destinatario_id) = least(f.follower_id, f.following_id)
      and greatest(a.solicitante_id, a.destinatario_id) = greatest(f.follower_id, f.following_id)
  );

-- Faz a API (PostgREST) enxergar a tabela e as funções novas na hora.
notify pgrst, 'reload schema';

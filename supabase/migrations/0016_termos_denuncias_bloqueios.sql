-- Foque · 0016 · Termos de uso, denúncias e bloqueio de pessoas
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0001 a 0015.
-- Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/moderacao.md.
--
-- 1. Termos de uso: guarda a versão aceita e quando.
-- 2. Bloqueio: some um para o outro, nos dois sentidos.
-- 3. Denúncias: o app só envia; quem lê é o dono do app, pelo painel do Supabase.
-- 4. Moderação: funções que só o dono do app usa, no SQL Editor.

-- Esquema interno: a API do Supabase não o expõe e o app não tem acesso a ele.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Termos de uso
-- ---------------------------------------------------------------------------
-- null = ainda não aceitou. A versão atual fica no app (src/domain/termos.ts).
alter table public.profiles add column if not exists termos_versao integer;
alter table public.profiles add column if not exists termos_aceitos_em timestamptz;

create or replace function public.aceitar_termos(p_versao integer)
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
  if p_versao is null or p_versao not between 1 and 1000 then
    raise exception 'Versão inválida' using errcode = '22023';
  end if;

  -- Aceitar de novo a mesma versão não muda a data do primeiro aceite.
  update public.profiles
  set termos_versao = p_versao, termos_aceitos_em = now()
  where id = uid and coalesce(termos_versao, 0) < p_versao;
end;
$$;

revoke execute on function public.aceitar_termos(integer) from public, anon;
grant execute on function public.aceitar_termos(integer) to authenticated;

-- criar_perfil_novo_usuario (da 0001): mesmo comportamento, e guarda o aceite
-- marcado na tela de cadastro (vem nos dados do cadastro, como o @).
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nome text := lower(nullif(trim(new.raw_user_meta_data ->> 'username'), ''));
  v_termos text := new.raw_user_meta_data ->> 'termos_versao';
begin
  if nome is not null and nome !~ '^[a-z0-9_.]{3,20}$' then
    nome := null;
  end if;

  begin
    insert into public.profiles (id, username) values (new.id, nome);
  exception when unique_violation then
    -- @ já usado por outra pessoa: cria sem @ e o app pede para escolher outro.
    insert into public.profiles (id, username) values (new.id, null);
  end;

  if v_termos ~ '^[1-9][0-9]{0,2}$' then
    update public.profiles
    set termos_versao = v_termos::integer, termos_aceitos_em = now()
    where id = new.id;
  end if;

  insert into public.progress (user_id) values (new.id);
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Bloqueio de pessoas
-- ---------------------------------------------------------------------------
create table if not exists public.bloqueios (
  bloqueador_id uuid not null references public.profiles (id) on delete cascade,
  bloqueado_id uuid not null references public.profiles (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (bloqueador_id, bloqueado_id),
  check (bloqueador_id <> bloqueado_id)
);

create index if not exists bloqueios_bloqueado_idx on public.bloqueios (bloqueado_id);

-- Só pelas funções abaixo: quem foi bloqueado não consegue descobrir isso.
alter table public.bloqueios enable row level security;
revoke all on public.bloqueios from anon, authenticated;

-- Quem não pode aparecer para quem está logado: as pessoas que bloqueou e as que o bloquearam.
create or replace function privado.ids_bloqueados()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select bloqueado_id from public.bloqueios where bloqueador_id = (select auth.uid())
  union
  select bloqueador_id from public.bloqueios where bloqueado_id = (select auth.uid());
$$;

revoke execute on function privado.ids_bloqueados() from public, anon;
-- As regras de acesso abaixo rodam em nome de quem está logado.
grant execute on function privado.ids_bloqueados() to authenticated;

create or replace function public.bloquear_pessoa(p_id uuid)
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
  if p_id is null or p_id = uid or not exists (select 1 from public.profiles where id = p_id) then
    raise exception 'Pessoa inválida' using errcode = '22023';
  end if;

  insert into public.bloqueios (bloqueador_id, bloqueado_id) values (uid, p_id)
  on conflict do nothing;

  -- Acaba a amizade e somem os pedidos entre os dois, em qualquer situação.
  delete from public.amizades
  where (solicitante_id = uid and destinatario_id = p_id)
     or (solicitante_id = p_id and destinatario_id = uid);
  delete from public.follows
  where (follower_id = uid and following_id = p_id)
     or (follower_id = p_id and following_id = uid);

  -- Pontos que um deu ao outro continuam valendo, mas o aviso com o @ não aparece mais.
  update public.pontos_de_amigos
  set visto = true
  where not visto
    and ((remetente_id = uid and destinatario_id = p_id)
      or (remetente_id = p_id and destinatario_id = uid));
end;
$$;

revoke execute on function public.bloquear_pessoa(uuid) from public, anon;
grant execute on function public.bloquear_pessoa(uuid) to authenticated;

-- Desbloquear não refaz a amizade.
create or replace function public.desbloquear_pessoa(p_id uuid)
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
  delete from public.bloqueios where bloqueador_id = uid and bloqueado_id = p_id;
end;
$$;

revoke execute on function public.desbloquear_pessoa(uuid) from public, anon;
grant execute on function public.desbloquear_pessoa(uuid) to authenticated;

-- Só quem eu bloqueei. Quem me bloqueou não aparece aqui.
create or replace function public.meus_bloqueios()
returns table (id uuid, username text, aparencia text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.aparencia
  from public.bloqueios b
  join public.profiles p on p.id = b.bloqueado_id
  where b.bloqueador_id = (select auth.uid())
  order by b.criado_em desc;
$$;

revoke execute on function public.meus_bloqueios() from public, anon;
grant execute on function public.meus_bloqueios() to authenticated;

-- Perfis e nível: quem tem bloqueio com a pessoa não aparece.
drop policy if exists "Perfis visíveis para usuários logados" on public.profiles;
create policy "Perfis visíveis para usuários logados"
  on public.profiles for select
  to authenticated
  using (id not in (select privado.ids_bloqueados()));

create or replace function public.niveis_de(p_ids uuid[])
returns table (user_id uuid, nivel integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.user_id,
    greatest(1, floor((1 + sqrt(1 + 4 * p.pontos_totais / 15.0)) / 2))::integer as nivel
  from public.progress p
  where auth.uid() is not null
    and p.user_id = any (p_ids[1:100])
    and p.user_id not in (select privado.ids_bloqueados());
$$;

revoke execute on function public.niveis_de(uuid[]) from public, anon;
grant execute on function public.niveis_de(uuid[]) to authenticated;

drop policy if exists "Ver conquistas de qualquer pessoa" on public.conquistas_obtidas;
create policy "Ver conquistas de qualquer pessoa"
  on public.conquistas_obtidas for select to authenticated
  using (user_id not in (select privado.ids_bloqueados()));

-- pedir_amizade (da 0015): mesmo comportamento, e recusa quando há bloqueio entre os dois.
-- O erro é o mesmo de "pessoa não encontrada", para não contar que houve bloqueio.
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
  if not exists (select 1 from public.profiles where id = p_destinatario)
    or p_destinatario in (select privado.ids_bloqueados()) then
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
-- 3. Denúncias. O app só envia: ninguém lê pelo app, nem quem denunciou.
-- Se quem denunciou excluir a conta, a denúncia fica sem autor. Se for a pessoa
-- denunciada, a denúncia some junto com o resto dos dados dela.
-- ---------------------------------------------------------------------------
create table if not exists public.denuncias (
  id bigint generated always as identity primary key,
  denunciante_id uuid references public.profiles (id) on delete set null,
  denunciado_id uuid not null references public.profiles (id) on delete cascade,
  motivo text not null check (motivo in ('username', 'foco', 'assedio', 'falsa', 'menor', 'outro')),
  detalhe text check (char_length(detalhe) <= 500),
  -- O que aparecia na hora da denúncia: @, foco em andamento e nomes nas conquistas.
  conteudo jsonb not null default '{}',
  criada_em timestamptz not null default now(),
  -- null = ainda não olhada.
  resolvida_em timestamptz,
  nota text
);

create index if not exists denuncias_denunciante_idx on public.denuncias (denunciante_id, criada_em);
create index if not exists denuncias_denunciado_idx on public.denuncias (denunciado_id);
-- Uma denúncia aberta por motivo entre as mesmas duas pessoas.
create unique index if not exists denuncias_uma_aberta_idx
  on public.denuncias (denunciante_id, denunciado_id, motivo) where resolvida_em is null;

alter table public.denuncias enable row level security;
revoke all on public.denuncias from anon, authenticated;

-- Erros: 22023 dado inválido; P0001 passou do limite de denúncias.
create or replace function public.denunciar(p_id uuid, p_motivo text, p_detalhe text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_denuncias_por_dia constant integer := 20;
  uid uuid := auth.uid();
  v_detalhe text := nullif(trim(p_detalhe), '');
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if p_id is null or p_id = uid or not exists (select 1 from public.profiles where id = p_id) then
    raise exception 'Pessoa inválida' using errcode = '22023';
  end if;
  if p_motivo is null or p_motivo not in ('username', 'foco', 'assedio', 'falsa', 'menor', 'outro') then
    raise exception 'Motivo inválido' using errcode = '22023';
  end if;
  if char_length(v_detalhe) > 500 then
    raise exception 'Texto longo demais' using errcode = '22023';
  end if;

  -- Trava a linha da pessoa: denúncias ao mesmo tempo não escapam do limite.
  perform 1 from public.progress where user_id = uid for update;

  -- Já denunciou pelo mesmo motivo e ainda não foi olhada: só atualiza o texto.
  update public.denuncias
  set detalhe = coalesce(v_detalhe, detalhe)
  where denunciante_id = uid and denunciado_id = p_id and motivo = p_motivo and resolvida_em is null;
  if found then
    return;
  end if;

  if (
    select count(*) from public.denuncias
    where denunciante_id = uid and criada_em > now() - interval '24 hours'
  ) >= c_denuncias_por_dia then
    raise exception 'Muitas denúncias' using errcode = 'P0001';
  end if;

  insert into public.denuncias (denunciante_id, denunciado_id, motivo, detalhe, conteudo)
  values (uid, p_id, p_motivo, v_detalhe, jsonb_build_object(
    'username', (select username from public.profiles where id = p_id),
    'foco_agora', (select tarefa from public.focos_ativos where user_id = p_id and fim_previsto > now()),
    'conquistas', (
      select coalesce(jsonb_agg(nome order by nivel desc), '[]')
      from public.conquistas_foco where user_id = p_id and nivel >= 1
    )
  ));
end;
$$;

revoke execute on function public.denunciar(uuid, text, text) from public, anon;
grant execute on function public.denunciar(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Moderação: só o dono do app, no SQL Editor do Supabase.
-- ---------------------------------------------------------------------------
-- @ que ninguém pode usar.
create table if not exists privado.usernames_proibidos (
  username text primary key,
  criado_em timestamptz not null default now()
);

-- Nomes de foco que só o dono deles continua vendo.
create table if not exists privado.focos_ocultos (
  user_id uuid not null references public.profiles (id) on delete cascade,
  chave text not null,
  criado_em timestamptz not null default now(),
  primary key (user_id, chave)
);

create or replace function privado.foco_oculto(p_user_id uuid, p_chave text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from privado.focos_ocultos where user_id = p_user_id and chave = p_chave);
$$;

revoke execute on function privado.foco_oculto(uuid, text) from public, anon;
grant execute on function privado.foco_oculto(uuid, text) to authenticated;

drop policy if exists "Ver conquistas por foco" on public.conquistas_foco;
create policy "Ver conquistas por foco"
  on public.conquistas_foco for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      nivel >= 1
      and user_id not in (select privado.ids_bloqueados())
      and not privado.foco_oculto(user_id, chave)
    )
  );

-- "Focando agora": um nome oculto aparece para os amigos só como "Foco".
create or replace function privado.esconder_foco_ativo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if privado.foco_oculto(new.user_id, public.chave_do_foco(new.tarefa)) then
    new.tarefa := 'Foco';
  end if;
  return new;
end;
$$;

revoke execute on function privado.esconder_foco_ativo() from public, anon, authenticated;

drop trigger if exists esconder_foco_ativo on public.focos_ativos;
create trigger esconder_foco_ativo
  before insert or update of tarefa on public.focos_ativos
  for each row execute function privado.esconder_foco_ativo();

-- Um @ proibido dá o mesmo erro de um @ já usado.
create or replace function privado.conferir_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from privado.usernames_proibidos where username = new.username) then
    raise exception 'Esse @ não pode ser usado' using errcode = '23505';
  end if;
  return new;
end;
$$;

revoke execute on function privado.conferir_username() from public, anon, authenticated;

drop trigger if exists conferir_username on public.profiles;
create trigger conferir_username
  before insert or update of username on public.profiles
  for each row execute function privado.conferir_username();

create or replace function public.username_disponivel(nome text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where username = lower(trim(nome)))
    and not exists (select 1 from privado.usernames_proibidos where username = lower(trim(nome)));
$$;

revoke execute on function public.username_disponivel(text) from public;
grant execute on function public.username_disponivel(text) to anon, authenticated;

-- Denúncias esperando resposta: select * from privado.denuncias_abertas;
create or replace view privado.denuncias_abertas as
  select
    d.id,
    d.criada_em,
    d.motivo,
    d.detalhe,
    alvo.username as denunciado,
    autor.username as denunciante,
    d.conteudo,
    (select count(*) from public.denuncias t where t.denunciado_id = d.denunciado_id) as total_contra
  from public.denuncias d
  join public.profiles alvo on alvo.id = d.denunciado_id
  left join public.profiles autor on autor.id = d.denunciante_id
  where d.resolvida_em is null
  order by d.criada_em;

-- Marca como resolvida: select privado.resolver_denuncia(12, 'o que foi feito');
create or replace function privado.resolver_denuncia(p_id bigint, p_nota text default null)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.denuncias set resolvida_em = now(), nota = p_nota
  where id = p_id and resolvida_em is null;
  if not found then
    raise exception 'Denúncia % não encontrada ou já resolvida', p_id;
  end if;
end;
$$;

-- Tira um @ ofensivo e impede que ele volte. O app pede outro @ à pessoa:
-- select privado.remover_username('nome');
create or replace function privado.remover_username(p_username text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_nome text := lower(trim(p_username));
begin
  update public.profiles set username = null where username = v_nome;
  if not found then
    raise exception 'Ninguém usa o @%', v_nome;
  end if;
  insert into privado.usernames_proibidos (username) values (v_nome) on conflict do nothing;
end;
$$;

-- Esconde dos outros um nome de foco: select privado.ocultar_foco('nome_da_pessoa', 'nome do foco');
create or replace function privado.ocultar_foco(p_username text, p_foco text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.profiles where username = lower(trim(p_username));
  if v_id is null then
    raise exception 'Ninguém usa o @%', p_username;
  end if;
  insert into privado.focos_ocultos (user_id, chave) values (v_id, public.chave_do_foco(p_foco))
  on conflict do nothing;
  -- Se está focando agora com esse nome, o gatilho troca na hora.
  update public.focos_ativos set tarefa = tarefa where user_id = v_id;
end;
$$;

revoke execute on function privado.resolver_denuncia(bigint, text) from public, anon, authenticated;
revoke execute on function privado.remover_username(text) from public, anon, authenticated;
revoke execute on function privado.ocultar_foco(text, text) from public, anon, authenticated;
revoke all on all tables in schema privado from public, anon, authenticated;

-- Faz a API (PostgREST) enxergar as mudanças na hora.
notify pgrst, 'reload schema';

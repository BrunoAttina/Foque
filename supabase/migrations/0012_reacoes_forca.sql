-- Foque · 0012 · Reações "Força! 🐟" da Banquisa do Foco
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0004_foco_ativo.sql e 0011_amizades.sql.
-- Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/banquisa-do-foco.md.

-- ---------------------------------------------------------------------------
-- Reações: um amigo manda "Força!" para quem está focando.
-- Uma por amigo a cada sessão de foco (a sessão é identificada pelo início em focos_ativos).
-- ---------------------------------------------------------------------------
create table if not exists public.reacoes_foco (
  id uuid primary key default gen_random_uuid(),
  remetente_id uuid not null references public.profiles (id) on delete cascade,
  destinatario_id uuid not null references public.profiles (id) on delete cascade,
  -- Início da sessão de foco de quem recebe (focos_ativos.inicio).
  foco_inicio timestamptz not null,
  criada_em timestamptz not null default now(),
  -- Quem recebeu já viu o aviso.
  vista boolean not null default false,
  constraint reacoes_foco_uma_por_sessao unique (remetente_id, destinatario_id, foco_inicio),
  check (remetente_id <> destinatario_id)
);

create index if not exists reacoes_foco_nao_vistas_idx
  on public.reacoes_foco (destinatario_id)
  where not vista;

alter table public.reacoes_foco enable row level security;

-- Cada um vê as reações que mandou e as que recebeu.
drop policy if exists "Ver reações que mandei ou recebi" on public.reacoes_foco;
create policy "Ver reações que mandei ou recebi"
  on public.reacoes_foco for select
  to authenticated
  using (
    remetente_id = (select auth.uid())
    or destinatario_id = (select auth.uid())
  );

-- Sem política de escrita: só as funções abaixo alteram a tabela.
revoke all on public.reacoes_foco from anon;
revoke insert, update, delete on public.reacoes_foco from authenticated;
grant select on public.reacoes_foco to authenticated;

-- ---------------------------------------------------------------------------
-- Mandar "Força!" para um amigo que está focando agora.
-- Devolve 'enviada' ou 'repetida' (já tinha mandado nesta sessão dele).
-- Erros: 42501 não são amigos; 22023 a pessoa não está focando agora.
-- ---------------------------------------------------------------------------
create or replace function public.mandar_forca(p_destinatario uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_inicio timestamptz;
  v_linhas integer;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;
  if p_destinatario is null or p_destinatario = uid then
    raise exception 'Reação inválida' using errcode = '22023';
  end if;
  if not public.sao_amigos(uid, p_destinatario) then
    raise exception 'Só entre amigos' using errcode = '42501';
  end if;

  select f.inicio into v_inicio
  from public.focos_ativos f
  where f.user_id = p_destinatario and f.fim_previsto > now();
  if v_inicio is null then
    raise exception 'Não está focando agora' using errcode = '22023';
  end if;

  insert into public.reacoes_foco (remetente_id, destinatario_id, foco_inicio)
  values (uid, p_destinatario, v_inicio)
  on conflict on constraint reacoes_foco_uma_por_sessao do nothing;
  get diagnostics v_linhas = row_count;

  return case when v_linhas > 0 then 'enviada' else 'repetida' end;
end;
$$;

revoke execute on function public.mandar_forca(uuid) from public, anon;
grant execute on function public.mandar_forca(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Reações novas da sessão de foco atual de quem está logado, de quem mandou primeiro
-- para o último. Marca todas as não vistas como vistas (as de sessões antigas também,
-- sem devolver: o aviso só faz sentido durante o foco).
-- ---------------------------------------------------------------------------
create or replace function public.receber_forcas()
returns table (id uuid, username text, criada_em timestamptz)
language sql
volatile
security definer
set search_path = ''
as $$
  with marcadas as (
    update public.reacoes_foco r
    set vista = true
    where r.destinatario_id = (select auth.uid())
      and not r.vista
    returning r.id, r.remetente_id, r.foco_inicio, r.criada_em
  )
  select m.id, p.username, m.criada_em
  from marcadas m
  join public.profiles p on p.id = m.remetente_id
  join public.focos_ativos f
    on f.user_id = (select auth.uid())
   and f.inicio = m.foco_inicio
   and f.fim_previsto > now()
  order by m.criada_em;
$$;

revoke execute on function public.receber_forcas() from public, anon;
grant execute on function public.receber_forcas() to authenticated;

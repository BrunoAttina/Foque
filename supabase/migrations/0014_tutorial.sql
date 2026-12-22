-- Foque · 0014 · Tutorial: apresentação e Primeiros passos
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0001 a 0013.
-- Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/tutorial.md.

-- ---------------------------------------------------------------------------
-- Perfil: quando a pessoa viu a apresentação, fechou os Primeiros passos e
-- recebeu a recompensa deles. null = ainda não.
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists tutorial_visto_em timestamptz;
alter table public.profiles add column if not exists passos_dispensados_em timestamptz;
alter table public.profiles add column if not exists passos_recompensa_em timestamptz;

-- Quem já tinha conta antes desta versão não vê nada novo.
-- (Só roda uma vez de verdade: guarda a data em que a 0014 foi aplicada.)
create table if not exists public.migracoes_aplicadas (
  nome text primary key,
  aplicada_em timestamptz not null default now()
);
revoke all on public.migracoes_aplicadas from anon, authenticated;

do $$
begin
  if not exists (select 1 from public.migracoes_aplicadas where nome = '0014_tutorial') then
    update public.profiles
    set tutorial_visto_em = coalesce(tutorial_visto_em, now()),
        passos_dispensados_em = coalesce(passos_dispensados_em, now());
    insert into public.migracoes_aplicadas (nome) values ('0014_tutorial');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Passos marcados pelo app (hoje só "conhecer_loja"; os outros o servidor
-- confere pelos dados que já existem).
-- ---------------------------------------------------------------------------
create table if not exists public.passos_tutorial (
  user_id uuid not null references public.profiles (id) on delete cascade,
  passo text not null check (passo in ('conhecer_loja')),
  feito_em timestamptz not null default now(),
  primary key (user_id, passo)
);

alter table public.passos_tutorial enable row level security;

drop policy if exists "Ver os próprios passos" on public.passos_tutorial;
create policy "Ver os próprios passos"
  on public.passos_tutorial for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.passos_tutorial from anon;
revoke insert, update, delete on public.passos_tutorial from authenticated;
grant select on public.passos_tutorial to authenticated;

-- ---------------------------------------------------------------------------
-- Marca que a pessoa viu (ou pulou) a apresentação.
-- ---------------------------------------------------------------------------
create or replace function public.marcar_tutorial_visto()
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
  update public.profiles
  set tutorial_visto_em = coalesce(tutorial_visto_em, now())
  where id = uid;
end;
$$;

revoke execute on function public.marcar_tutorial_visto() from public, anon;
grant execute on function public.marcar_tutorial_visto() to authenticated;

-- ---------------------------------------------------------------------------
-- Marca um passo feito pelo app. Repetir não faz nada.
-- ---------------------------------------------------------------------------
create or replace function public.marcar_passo(p_passo text)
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
  if p_passo is distinct from 'conhecer_loja' then
    raise exception 'Passo inválido' using errcode = '22023';
  end if;
  insert into public.passos_tutorial (user_id, passo) values (uid, p_passo)
  on conflict (user_id, passo) do nothing;
end;
$$;

revoke execute on function public.marcar_passo(text) from public, anon;
grant execute on function public.marcar_passo(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Fecha o cartão de Primeiros passos de vez.
-- ---------------------------------------------------------------------------
create or replace function public.dispensar_passos()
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
  update public.profiles
  set passos_dispensados_em = coalesce(passos_dispensados_em, now())
  where id = uid;
end;
$$;

revoke execute on function public.dispensar_passos() from public, anon;
grant execute on function public.dispensar_passos() to authenticated;

-- ---------------------------------------------------------------------------
-- Situação dos Primeiros passos de quem está logado.
-- Os passos são conferidos pelos dados: cada um fica feito mesmo que o app
-- não tenha avisado (ex.: sem internet na hora).
-- Com os 4 feitos, dá as 10 moedas uma única vez ("recompensa_agora" = true
-- só na chamada que deu as moedas).
-- ---------------------------------------------------------------------------
create or replace function public.meus_primeiros_passos()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_criar boolean;
  v_concluir boolean;
  v_amigo boolean;
  v_loja boolean;
  v_recompensa timestamptz;
  v_dispensado timestamptz;
  v_agora boolean := false;
  c_moedas constant integer := 10;
begin
  if uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  select passos_recompensa_em, passos_dispensados_em into v_recompensa, v_dispensado
  from public.profiles where id = uid;

  -- Focos de uma vez somem ao concluir: uma sessão também conta como "criou um foco".
  v_criar := exists (select 1 from public.tasks where user_id = uid)
          or exists (select 1 from public.focus_sessions where user_id = uid);
  v_concluir := exists (
    select 1 from public.focus_sessions where user_id = uid and status = 'concluida'
  );
  -- Pediu amizade para alguém, ou aceitou o pedido de alguém.
  v_amigo := exists (
    select 1 from public.amizades a
    where a.solicitante_id = uid
       or (a.destinatario_id = uid and a.status = 'aceita')
  );
  v_loja := exists (
    select 1 from public.passos_tutorial where user_id = uid and passo = 'conhecer_loja'
  );

  if v_criar and v_concluir and v_amigo and v_loja and v_recompensa is null then
    update public.profiles
    set passos_recompensa_em = now()
    where id = uid and passos_recompensa_em is null;
    if found then
      insert into public.carteiras (user_id, moedas) values (uid, c_moedas)
      on conflict (user_id) do update
      set moedas = public.carteiras.moedas + excluded.moedas,
          updated_at = now();
      v_recompensa := now();
      v_agora := true;
    end if;
  end if;

  return jsonb_build_object(
    'criar_foco', v_criar,
    'concluir_foco', v_concluir,
    'adicionar_amigo', v_amigo,
    'conhecer_loja', v_loja,
    'moedas', c_moedas,
    'recompensa_em', v_recompensa,
    'recompensa_agora', v_agora,
    'dispensado_em', v_dispensado
  );
end;
$$;

revoke execute on function public.meus_primeiros_passos() from public, anon;
grant execute on function public.meus_primeiros_passos() to authenticated;

-- Faz a API (PostgREST) enxergar as mudanças na hora.
notify pgrst, 'reload schema';

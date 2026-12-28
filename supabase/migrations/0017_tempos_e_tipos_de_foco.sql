-- Foque · 0017 · Tempos curtos e conquistas por tipo de foco
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende de 0009, 0010 e 0016. Pode rodar mais de uma vez sem erro.
-- Ver Documentacao/focos.md e Documentacao/conquistas.md.
--
-- Regras:
-- - Um foco pode ter de 5 a 120 minutos, de 5 em 5 (antes: só 15, 30, 45 ou 60).
-- - O tipo sai da duração: curto (5 a 14), médio (15 a 44) e longo (45 ou mais).
-- - Conquistas por tipo: 7 níveis para cada tipo, 10 moedas por nível.
-- - As conquistas por tarefa passam a contar focos a partir de 5 minutos (antes: 15).
-- - Retroativo: no fim do arquivo, todos os usuários são avaliados uma vez.
--
-- Quem ainda está na versão anterior do app continua usando normalmente.

begin;

-- ---------------------------------------------------------------------------
-- Durações: de 5 a 120 minutos, de 5 em 5.
-- ---------------------------------------------------------------------------
alter table public.tasks drop constraint if exists tasks_duracao_fixa;
alter table public.tasks drop constraint if exists tasks_duracao_permitida;
alter table public.tasks
  add constraint tasks_duracao_permitida
  check (duracao_minutos between 5 and 120 and duracao_minutos % 5 = 0);

-- ---------------------------------------------------------------------------
-- Tipo de um foco pela duração. null: curto demais para contar (testes de 1 minuto).
-- As mesmas faixas estão em src/domain/tarefas.ts.
-- ---------------------------------------------------------------------------
create or replace function public.tipo_do_foco(p_minutos integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_minutos >= 45 then 'longo'
    when p_minutos >= 15 then 'medio'
    when p_minutos >= 5 then 'curto'
  end;
$$;

revoke execute on function public.tipo_do_foco(integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Níveis das conquistas por tipo. Mudar um nome ou uma meta é um update.
-- ---------------------------------------------------------------------------
create table if not exists public.niveis_conquista_tipo (
  tipo text not null check (tipo in ('curto', 'medio', 'longo')),
  nivel integer not null check (nivel between 1 and 20),
  meta integer not null check (meta > 0),
  titulo text not null,
  cor text not null,
  primary key (tipo, nivel),
  unique (tipo, meta)
);

insert into public.niveis_conquista_tipo (tipo, nivel, meta, titulo, cor) values
  ('curto', 1, 15,  'Foca Ligeira', 'gelo'),
  ('curto', 2, 30,  'Foca Ligeira', 'bronze'),
  ('curto', 3, 60,  'Foca Ligeira', 'prata'),
  ('curto', 4, 100, 'Foca Ligeira', 'ouro'),
  ('curto', 5, 150, 'Foca Ligeira', 'diamante'),
  ('curto', 6, 225, 'Foca Ligeira', 'aurora'),
  ('curto', 7, 300, 'Foca Ligeira', 'arco-iris'),
  ('medio', 1, 10,  'Foca Constante', 'gelo'),
  ('medio', 2, 20,  'Foca Constante', 'bronze'),
  ('medio', 3, 40,  'Foca Constante', 'prata'),
  ('medio', 4, 65,  'Foca Constante', 'ouro'),
  ('medio', 5, 100, 'Foca Constante', 'diamante'),
  ('medio', 6, 150, 'Foca Constante', 'aurora'),
  ('medio', 7, 200, 'Foca Constante', 'arco-iris'),
  ('longo', 1, 5,   'Foca de Fôlego', 'gelo'),
  ('longo', 2, 10,  'Foca de Fôlego', 'bronze'),
  ('longo', 3, 20,  'Foca de Fôlego', 'prata'),
  ('longo', 4, 35,  'Foca de Fôlego', 'ouro'),
  ('longo', 5, 50,  'Foca de Fôlego', 'diamante'),
  ('longo', 6, 75,  'Foca de Fôlego', 'aurora'),
  ('longo', 7, 100, 'Foca de Fôlego', 'arco-iris')
on conflict (tipo, nivel) do nothing;

alter table public.niveis_conquista_tipo enable row level security;
drop policy if exists "Ler os níveis das conquistas por tipo" on public.niveis_conquista_tipo;
create policy "Ler os níveis das conquistas por tipo"
  on public.niveis_conquista_tipo for select to authenticated using (true);
revoke all on public.niveis_conquista_tipo from anon, authenticated;
grant select on public.niveis_conquista_tipo to authenticated;

-- ---------------------------------------------------------------------------
-- Conquistas por tipo: uma linha por tipo de cada pessoa.
-- Tabela separada das outras: a versão anterior do app não a lê e não se confunde.
-- ---------------------------------------------------------------------------
create table if not exists public.conquistas_tipo (
  user_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('curto', 'medio', 'longo')),
  -- Focos concluídos desse tipo.
  quantidade integer not null default 0,
  -- 0 = ainda sem conquista; 1 a 7 = nível em niveis_conquista_tipo.
  nivel integer not null default 0,
  -- Quando o nível atual foi alcançado.
  nivel_em timestamptz,
  atualizada_em timestamptz not null default now(),
  -- false até o app mostrar o destaque "Conquista desbloqueada".
  vista boolean not null default true,
  primary key (user_id, tipo)
);

alter table public.conquistas_tipo enable row level security;
-- Como nas por tarefa: os outros veem só as que já viraram conquista, e quem bloqueou não vê.
drop policy if exists "Ver conquistas por tipo" on public.conquistas_tipo;
create policy "Ver conquistas por tipo"
  on public.conquistas_tipo for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (nivel >= 1 and user_id not in (select privado.ids_bloqueados()))
  );
revoke all on public.conquistas_tipo from anon, authenticated;
grant select on public.conquistas_tipo to authenticated;

-- ---------------------------------------------------------------------------
-- avaliar_conquistas (da 0010): mesmo comportamento, mais as conquistas por tipo.
-- As por tarefa passam a contar focos a partir de 5 minutos.
-- ---------------------------------------------------------------------------
create or replace function public.avaliar_conquistas(p_uid uuid, p_ja_vistas boolean default false)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Moedas por conquista. Mudar aqui muda para todas.
  c_moedas constant integer := 10;
  v record;
  v_novas integer := 0;
  v_qtd integer;
  r record;
  v_nivel_novo integer;
  v_nivel_antigo integer;
begin
  if p_uid is null then
    return 0;
  end if;

  select * into v from public.valores_de_conquista(p_uid);

  -- Fixas: insere as que bateram a meta e ainda não tinham sido ganhas.
  with ganhas as (
    insert into public.conquistas_obtidas (user_id, conquista_id, moedas, vista)
    select p_uid, c.id, c_moedas, p_ja_vistas
    from public.conquistas c
    where c.ativa
      and case c.categoria
        when 'pontos'    then v.pontos >= c.meta
        when 'focos'     then v.focos >= c.meta
        when 'variedade' then v.variedade >= c.meta
        when 'compras'   then v.compras >= c.meta
        when 'gasto'     then v.gasto >= c.meta
        when 'colecao'   then v.aparencias_total > 0 and v.aparencias >= v.aparencias_total
        else false
      end
    on conflict (user_id, conquista_id) do nothing
    returning 1
  )
  select count(*) into v_qtd from ganhas;
  v_novas := v_novas + v_qtd;

  -- Por tarefa: uma por nome de foco, contando focos concluídos de 5 min ou mais.
  for r in
    select
      public.chave_do_foco(s.tarefa) as chave,
      (array_agg(trim(s.tarefa) order by s.fim desc))[1] as nome,
      count(*)::integer as quantidade
    from public.focus_sessions s
    where s.user_id = p_uid and s.status = 'concluida' and s.duracao_minutos >= 5
    group by public.chave_do_foco(s.tarefa)
  loop
    select coalesce(max(n.nivel), 0) into v_nivel_novo
    from public.niveis_conquista_foco n
    where n.meta <= r.quantidade;

    select cf.nivel into v_nivel_antigo
    from public.conquistas_foco cf
    where cf.user_id = p_uid and cf.chave = r.chave
    for update;
    v_nivel_antigo := coalesce(v_nivel_antigo, 0);

    insert into public.conquistas_foco (user_id, chave, nome, quantidade, nivel, nivel_em, atualizada_em, vista)
    values (
      p_uid, r.chave, r.nome, r.quantidade, greatest(v_nivel_novo, v_nivel_antigo),
      case when v_nivel_novo > 0 then now() end, now(),
      v_nivel_novo <= v_nivel_antigo or p_ja_vistas
    )
    on conflict (user_id, chave) do update
    set nome = excluded.nome,
        quantidade = excluded.quantidade,
        -- O nível nunca desce.
        nivel = greatest(public.conquistas_foco.nivel, excluded.nivel),
        nivel_em = case when excluded.nivel > public.conquistas_foco.nivel then now() else public.conquistas_foco.nivel_em end,
        atualizada_em = now(),
        vista = case when excluded.nivel > public.conquistas_foco.nivel then p_ja_vistas else public.conquistas_foco.vista end;

    -- Cada nível alcançado é uma conquista (subir de 0 para 2 paga duas).
    if v_nivel_novo > v_nivel_antigo then
      v_novas := v_novas + (v_nivel_novo - v_nivel_antigo);
    end if;
  end loop;

  -- Por tipo de foco: curto, médio e longo.
  for r in
    select public.tipo_do_foco(s.duracao_minutos) as tipo, count(*)::integer as quantidade
    from public.focus_sessions s
    where s.user_id = p_uid and s.status = 'concluida' and s.duracao_minutos >= 5
    group by public.tipo_do_foco(s.duracao_minutos)
  loop
    select coalesce(max(n.nivel), 0) into v_nivel_novo
    from public.niveis_conquista_tipo n
    where n.tipo = r.tipo and n.meta <= r.quantidade;

    select ct.nivel into v_nivel_antigo
    from public.conquistas_tipo ct
    where ct.user_id = p_uid and ct.tipo = r.tipo
    for update;
    v_nivel_antigo := coalesce(v_nivel_antigo, 0);

    insert into public.conquistas_tipo (user_id, tipo, quantidade, nivel, nivel_em, atualizada_em, vista)
    values (
      p_uid, r.tipo, r.quantidade, greatest(v_nivel_novo, v_nivel_antigo),
      case when v_nivel_novo > 0 then now() end, now(),
      v_nivel_novo <= v_nivel_antigo or p_ja_vistas
    )
    on conflict (user_id, tipo) do update
    set quantidade = excluded.quantidade,
        nivel = greatest(public.conquistas_tipo.nivel, excluded.nivel),
        nivel_em = case when excluded.nivel > public.conquistas_tipo.nivel then now() else public.conquistas_tipo.nivel_em end,
        atualizada_em = now(),
        vista = case when excluded.nivel > public.conquistas_tipo.nivel then p_ja_vistas else public.conquistas_tipo.vista end;

    if v_nivel_novo > v_nivel_antigo then
      v_novas := v_novas + (v_nivel_novo - v_nivel_antigo);
    end if;
  end loop;

  if v_novas > 0 then
    insert into public.carteiras (user_id, moedas) values (p_uid, v_novas * c_moedas)
    on conflict (user_id) do update
    set moedas = public.carteiras.moedas + excluded.moedas,
        updated_at = now();
  end if;

  return v_novas;
end;
$$;

revoke execute on function public.avaliar_conquistas(uuid, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Marca como vistas as conquistas por tipo já mostradas no destaque.
-- Separada de marcar_conquistas_vistas: a versão anterior do app chama aquela sem
-- mostrar as por tipo, que assim continuam esperando a atualização.
-- ---------------------------------------------------------------------------
create or replace function public.marcar_conquistas_tipo_vistas()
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
  update public.conquistas_tipo set vista = true where user_id = uid and not vista;
end;
$$;

revoke execute on function public.marcar_conquistas_tipo_vistas() from public, anon;
grant execute on function public.marcar_conquistas_tipo_vistas() to authenticated;

-- ---------------------------------------------------------------------------
-- Retroativo: avalia todos os usuários uma vez, com conquistas e moedas.
-- Rodar de novo não paga de novo (cada nível só é pago uma vez).
-- ---------------------------------------------------------------------------
do $$
declare
  p record;
begin
  for p in select id from public.profiles loop
    perform public.avaliar_conquistas(p.id, true);
  end loop;
end;
$$;

commit;

-- Faz a API (PostgREST) enxergar as tabelas e as funções novas na hora.
notify pgrst, 'reload schema';

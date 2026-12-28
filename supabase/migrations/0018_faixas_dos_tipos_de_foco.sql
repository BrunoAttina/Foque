-- Foque · 0018 · Novas faixas dos tipos de foco
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e clique em Run.
-- Depende da 0017. Pode rodar mais de uma vez sem erro. Não rode a 0017 de novo depois desta.
-- Ver Documentacao/focos.md e Documentacao/conquistas.md.
--
-- Faixas novas: curto (5 a 15 min), médio (20 a 35) e longo (40 ou mais).
-- Antes: curto (5 a 14), médio (15 a 44) e longo (45 ou mais).
--
-- Os focos já concluídos são contados de novo com as faixas novas. Nenhum nível já
-- ganho é perdido, e nenhuma moeda é retirada.

begin;

-- null: curto demais para contar (testes de 1 minuto).
-- As mesmas faixas estão em src/domain/tarefas.ts.
create or replace function public.tipo_do_foco(p_minutos integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_minutos >= 40 then 'longo'
    when p_minutos >= 20 then 'medio'
    when p_minutos >= 5 then 'curto'
  end;
$$;

revoke execute on function public.tipo_do_foco(integer) from public, anon, authenticated;

-- Zera as contagens antes de recontar: um tipo que ficou sem nenhum foco não passa
-- pela avaliação e guardaria o número antigo.
update public.conquistas_tipo set quantidade = 0;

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

# Focos (tarefas)

Um **foco** é uma tarefa que a pessoa cadastra para focar nela: tem nome, duração e uma regra de repetição. No código e no banco o nome antigo continua: `tarefas` / `tasks`.

**Status:** implementado. Migrations `0003_tarefas.sql` e `0009_focos_diarios.sql` aplicadas. Tempos livres e tipos de foco (versão 1.0.1): migration `0017_tempos_e_tipos_de_foco.sql`, aplicada em 2026-12-28. As faixas atuais dos tipos vêm da `0018_faixas_dos_tipos_de_foco.sql`, aplicada em 2026-12-28.

## Regras
- **Duração:** de **5 minutos a 2 horas, de 5 em 5**. O cadastro tem botões com os tempos mais comuns (5, 10, 15, 20, 25, 30, 40, 50 e 60) e o **"Outro tempo"**, com − e +. O padrão é **10 minutos**, para o primeiro foco ser fácil de concluir. A sessão sempre dura o tempo cadastrado no foco: a tela Focar não tem escolha de tempo.
- **Tipo:** a pessoa escolhe só o tempo, e o app mostra o tipo. Ele serve para as [conquistas por tipo](conquistas.md); os pontos são os mesmos (1 por minuto).

  | Tipo | Duração | Botões |
  | --- | --- | --- |
  | Curto | 5 a 15 min | 5, 10 e 15 |
  | Médio | 20 a 35 min | 20, 25 e 30 |
  | Longo | 40 min ou mais | 40, 50 e 60 |
- **Depois de concluir**, a pessoa escolhe no cadastro:
  - **Apagar o foco** (uma vez): o foco some da lista assim que uma sessão dele é concluída. É o padrão.
  - **Repetir todo dia** (diário): o foco fica na lista. Ao concluir, fica marcado como "feito hoje" e volta a ficar pendente no dia seguinte. Serve para hábitos, como ler 30 minutos por dia.
- **Só a sessão concluída conta.** Desistir ou sair do app (o gelo quebra) não apaga o foco nem o marca como feito.
- **Foco diário feito hoje** continua na lista e pode ser repetido no mesmo dia (botão "De novo"); os pontos e as moedas contam normalmente.
- **"Hoje"** é o dia no calendário do aparelho.
- **Sem nenhum foco cadastrado**, a tela Focar avisa que é preciso cadastrar um e mostra o botão **"Criar meu foco"**, que abre a aba Focos. O Foque só *fala* uma sugestão no balão; não há foco pronto para tocar.
- A lixeira da aba Focos continua apagando qualquer foco na hora.

## Telas
- **Focos (`tarefas.tsx`):** o cadastro tem o nome, a **Duração** (três colunas, Curto, Médio e Longo, com três botões cada, e o "Outro tempo"; componentes `EscolhaTempo` e `OpcaoTempo`) e **Depois de concluir** ("Apagar o foco" ou "Repetir todo dia"), com uma frase explicando a opção marcada. Cada foco da lista mostra o tempo, os pontos, o tipo e "Uma vez", "Todo dia" ou "Todo dia · feito hoje".
- **Focar (`index.tsx`):** na lista "Tarefas que precisam do seu foco", o foco diário tem o ícone de repetição, e o feito hoje, um check verde. Sem escolha da pessoa, a tela seleciona o primeiro foco que ainda não foi feito hoje.

## Dados (tabela `tasks`)
| Campo | O que é |
| --- | --- |
| `nome` | 1 a 60 caracteres |
| `duracao_minutos` | 5 a 120, múltiplo de 5 (restrição `tasks_duracao_permitida`, migration `0017`) |
| `repete_diariamente` | `true`: diário. `false`: de uma vez |
| `concluida_em` | Dia da última conclusão (`date`). Só é usado nos focos diários |

Só o dono lê e altera os próprios focos (RLS).

**Na migration `0009`:** os focos que já existiam viraram diários (para não sumirem ao serem concluídos) e as durações fora das quatro opções foram para a mais próxima (25 → 30).

## No app
- `src/domain/tarefas.ts`: `TIPOS_DE_FOCO`, `tipoDoFoco`, `ajustarTempo`, `validarTarefa`, `diaLocal`, `feitaHoje`.
- `src/services/tarefas.ts`: lista, cria, remove e marca como concluída.
- `src/store/tarefas.ts`: `concluir(id, agora)` é chamado quando a sessão termina (`src/store/sessao.ts`). O foco de uma vez sai da lista e o diário ganha a data de hoje, na hora, no aparelho.
- **Sem internet:** a conclusão fica em uma lista de pendências salva no aparelho (`pendentes`) e é enviada na próxima carga dos focos (ao abrir o app).

## Em aberto
- **Dias seguidos (sequência):** contar quantos dias seguidos um foco diário foi feito.
- **Editar um foco** (nome, duração, repetição) sem apagar e criar de novo.
- **Outras repetições:** dias da semana específicos.
- Hoje o cadastro guarda só a última conclusão, não o histórico por foco.

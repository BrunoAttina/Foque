# Tutorial de uso

> **Status:** planejado (2026-12-02). Nada disto está no código ainda.
> As decisões em aberto (seção 7) precisam ser respondidas antes de algumas tarefas.

Quando alguém **cria uma conta**, o app ensina como o Foque funciona em duas partes:

1. **Apresentação:** 4 telas curtas, com o Foque falando, logo depois de escolher o @.
2. **Primeiros passos:** um cartão na aba Focar com tarefas que a pessoa completa usando o app de verdade.

Objetivo: a pessoa entender a regra principal (focar sem sair do app), fazer o primeiro foco e chamar os amigos, sem ler um manual.

---

## 1. Quando aparece
- **Só para contas novas**, logo depois da tela **Escolher o @**. Vale para quem cria conta com e-mail e senha e para quem entra pela primeira vez com o Google (as duas passam por essa tela).
- Quem **já tinha conta** antes desta versão não vê a apresentação (a migration marca todos como "já viu").
- O app guarda **no servidor** que a pessoa já viu, então trocar de celular ou reinstalar não mostra de novo.
- **Pular** em qualquer tela conta como visto.
- Dá para **rever** quando quiser: botão **"Ver o tutorial"** no Perfil.

### Como o app decide
O layout principal já manda para **Escolher o @** quem está logado e não tem @. Na mesma regra entra o tutorial: logado, com @ e sem ter visto o tutorial → tela **Tutorial**. Ao terminar ou pular, o app marca como visto e segue para a aba Focar.

---

## 2. Parte 1: Apresentação
Telas que a pessoa passa para o lado (ou com o botão **"Próximo"**), com bolinhas mostrando em qual está. Botão **"Pular"** no canto de cima em todas. Cada tela tem o Foque animado e uma fala dele no balão, no mesmo estilo do app.

| # | Foque | Fala do Foque (título) | Texto de apoio |
| --- | --- | --- | --- |
| 1 | Acenando | **"Eu sou o Foque. Vou te ajudar a focar 🦭"** | Escolha uma tarefa, larga o celular e eu fico de olho. |
| 2 | Focando | **"Regra do Gelo Fino 🧊"** | A cada minuto de foco você ganha 1 ponto. Pode bloquear a tela e deixar o celular de lado, mas se sair do app, você perde o foco. |
| 3 | Comemorando | **"Pontos viram moedas 🐟"** | Cada ponto vale 1 moeda. Os pontos sobem seu nível; as moedas compram novas aparências na Loja. Ainda tem conquistas para desbloquear. |
| 4 | Cena da Banquisa | **"Foco é melhor em bando"** | Adicione amigos e veja quem está focando junto com você na Banquisa. Enquanto vocês focam, dá para dar **+1 Ponto de Foco** para cada amigo, uma vez por foco dele. Seu amigo só ganha o ponto se terminar o foco dele, e você só ganha os pontos que receber se terminar o seu. Os pontos recebidos somam à recompensa final. |

- Na última tela, o botão vira **"Bora focar!"** e leva para a aba Focar.
- Os textos seguem a personalidade do Foque (ver [roteiro-foque.md](roteiro-foque.md)), sem humilhar.
- A tela 4 usa uma imagem parada da Banquisa (gelo, a foca da pessoa e duas focas de amigos), montada com a arte que já existe.

---

## 3. Parte 2: Primeiros passos
Um cartão no topo da aba **Focar**, abaixo do cabeçalho, com o título **"Primeiros passos"**, uma barrinha de progresso (*"2 de 4"*) e a lista de tarefas. Cada tarefa é marcada **sozinha** quando a pessoa faz aquilo no app.

| # | Tarefa | Quando é marcada | Atalho ao tocar |
| --- | --- | --- | --- |
| 1 | **Crie seu primeiro foco** | Ao cadastrar um foco na aba Focos. | Abre a aba Focos. |
| 2 | **Conclua um foco** | Ao concluir uma sessão de foco (não vale desistir). | Rola até o botão Focar. |
| 3 | **Adicione um amigo** | Ao enviar um pedido de amizade (ou aceitar um). | Abre a aba Amigos. |
| 4 | **Conheça a Loja** | Ao abrir a aba Loja. | Abre a aba Loja. |

- Tarefa feita: risco verde e ✓. A próxima a fazer fica destacada.
- Ao completar tudo: o Foque comemora (*"Mandou bem! Agora é só manter o gelo firme. 🧊"*) e o cartão some.
- **Fechar:** um "x" esconde o cartão de vez (fica salvo como dispensado).
- As tarefas valem para a conta (ficam no servidor), não para o aparelho.
- Quem já tinha conta antes desta versão não vê o cartão.

---

## 4. Rever o tutorial
- Botão **"Ver o tutorial"** no Perfil, junto de "Histórico de focos" e "Encontrar amigos".
- Abre a mesma apresentação da Parte 1. Rever não muda os Primeiros passos.

---

## 5. Dados (planejado: migration `0014_tutorial.sql`)
| Objeto | O quê |
| --- | --- |
| `profiles.tutorial_visto_em` | Quando a pessoa terminou ou pulou a apresentação. `null` = mostrar. A migration preenche para todas as contas que já existem. |
| `profiles.passos_dispensados_em` | Quando a pessoa fechou o cartão de Primeiros passos. A migration preenche para as contas que já existem. |
| Tabela `passos_tutorial` | `user_id`, `passo` (`criar_foco`, `concluir_foco`, `adicionar_amigo`, `conhecer_loja`), `feito_em`. Um por passo. RLS: só o dono lê; escrita só pela função. |
| `marcar_tutorial_visto()` | Grava `tutorial_visto_em`. |
| `marcar_passo(p_passo)` | Marca um passo (repetir não faz nada). Se for o último, dá a recompensa (ver decisão 1). |
| `dispensar_passos()` | Grava `passos_dispensados_em`. |

O app marca os passos nos momentos certos: depois de criar um foco, ao concluir uma sessão, depois de pedir ou aceitar amizade e ao abrir a Loja. Sem internet, tenta de novo na próxima vez que acontecer (os passos não são críticos).

---

## 6. Tarefas de implementação
Em ordem. As marcadas com ⛔ dependem de uma decisão em aberto (seção 7).

| # | Tarefa | Depende de |
| --- | --- | --- |
| T1 | **Banco:** migration `0014` com as colunas, a tabela e as funções. | ⛔ decisão 1 (recompensa) |
| T2 | **Tela Tutorial** (`src/app/tutorial.tsx`): 4 telas com o Foque, bolinhas, "Pular", "Próximo" e "Bora focar!". | — |
| T3 | **Regra no layout principal:** logado, com @ e sem tutorial visto → Tutorial. | T1, T2 |
| T4 | **Cartão Primeiros passos** na aba Focar, com progresso, atalhos, "x" para fechar e comemoração no fim. | T1 |
| T5 | **Marcar os passos** nos lugares certos (criar foco, concluir, amizade, Loja). | T1 |
| T6 | **"Ver o tutorial"** no Perfil. | T2 |
| T7 | **Documentação e testes** com uma conta nova de teste (e-mail e Google) e com as contas que já existem (não podem ver nada novo). | todas |

---

## 7. Decisões em aberto
1. **Recompensa dos Primeiros passos:** dar moedas? Sugestão: **10 moedas ao completar os 4 passos** (o mesmo valor de uma conquista), ou nenhuma.
2. **Um quinto passo**, *"Dê +1 Ponto de Foco para um amigo"*? Ensina a Banquisa, mas depende de ter um amigo focando ao mesmo tempo, o que é difícil para quem acabou de chegar. Sugestão: deixar de fora.
3. **Imagem da tela 4:** usar uma imagem parada da Banquisa montada com a arte atual (sugestão), ou pedir uma arte própria no projeto arte-foque?

# Tutorial de uso

> **Status:** implementado (2026-12-22), com a migration `0014_tutorial.sql` aplicada no Supabase.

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
O layout principal (`src/app/_layout.tsx`) já manda para **Escolher o @** quem está logado e não tem @. Na mesma regra entra o tutorial: logado, com @ e sem ter visto o tutorial → tela **Tutorial**. Ao terminar ou pular, o app marca como visto e segue para a aba Focar.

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
- A tela 4 usa uma imagem da Banquisa montada com a arte que já existe (decisão 3): o gelo, a foca da pessoa (com a aparência dela) lendo, uma foca Ninja escrevendo e uma Bebê digitando, com o peixinho do Ponto de Foco sobre ela. As focas se mexem, mas não dá para tocar.
- Em telas baixas (menos de 760 pontos de altura), o Foque, a imagem e o texto ficam menores, para o texto caber sem rolar. Se ainda não couber, a tela rola.

---

## 3. Parte 2: Primeiros passos
Um cartão no topo da aba **Focar**, abaixo do cabeçalho, com o título **"Primeiros passos"**, uma barrinha de progresso (*"2 de 4"*) e a lista de tarefas. Cada tarefa é marcada **sozinha** quando a pessoa faz aquilo no app.

| # | Tarefa | Quando é marcada | Atalho ao tocar |
| --- | --- | --- | --- |
| 1 | **Crie seu primeiro foco** | Ao cadastrar um foco na aba Focos. | Abre a aba Focos. |
| 2 | **Conclua um foco** | Ao concluir uma sessão de foco (não vale desistir). | Rola até o botão Focar. |
| 3 | **Adicione um amigo** | Ao enviar um pedido de amizade (ou aceitar um). | Abre a aba Amigos. |
| 4 | **Conheça a Loja** | Ao abrir a aba Loja. | Abre a aba Loja. |

- Embaixo da barrinha: *"Complete tudo e ganhe 10 moedas 🐟"*.
- Tarefa feita: bolinha verde com ✓ e o texto riscado. A próxima a fazer fica destacada.
- Ao completar tudo: o cartão vira *"🎉 Mandou bem! Agora é só manter o gelo firme. 🧊"*, *"Você ganhou +10 moedas 🐟"* e o botão **Fechar**. As moedas entram na hora (o saldo do cabeçalho atualiza).
- **Fechar:** um "x" esconde o cartão de vez (fica salvo como dispensado).
- As tarefas valem para a conta (ficam no servidor), não para o aparelho.
- Quem já tinha conta antes desta versão não vê o cartão.
- O cartão é atualizado sempre que a aba Focar abre.

---

## 4. Rever o tutorial
- Botão **"Ver o tutorial"** no Perfil, junto de "Histórico de focos" e "Encontrar amigos".
- Abre a mesma apresentação da Parte 1. Rever não muda os Primeiros passos.

---

## 5. Dados (migration `0014_tutorial.sql`)
| Objeto | O quê |
| --- | --- |
| `profiles.tutorial_visto_em` | Quando a pessoa terminou ou pulou a apresentação. `null` = mostrar. |
| `profiles.passos_dispensados_em` | Quando a pessoa fechou o cartão de Primeiros passos. `null` = mostrar. |
| `profiles.passos_recompensa_em` | Quando recebeu as 10 moedas dos Primeiros passos. Garante que elas só vêm uma vez. |
| Tabela `migracoes_aplicadas` | Guarda que a `0014` já rodou. Na primeira vez, ela marca **todas as contas que já existiam** como "já viu" e "já fechou" (quem tinha conta não vê nada novo); rodar de novo não marca as contas novas. |
| Tabela `passos_tutorial` | Passos que só o app percebe: hoje só `conhecer_loja`. RLS: só o dono lê; escrita só pela função. |
| `marcar_tutorial_visto()` | Grava `tutorial_visto_em`. |
| `marcar_passo(p_passo)` | Marca `conhecer_loja` (repetir não faz nada). |
| `dispensar_passos()` | Grava `passos_dispensados_em`. |
| `meus_primeiros_passos()` | Devolve os 4 passos, conferidos pelos dados: **criar um foco** (tem foco cadastrado ou alguma sessão, já que focos de uma vez somem ao concluir), **concluir um foco** (alguma sessão concluída), **adicionar um amigo** (pediu amizade para alguém ou aceitou um pedido) e **conhecer a Loja**. Com os 4 feitos, dá as **10 moedas** uma única vez e avisa (`recompensa_agora`). |

Como os passos são conferidos pelos dados, eles ficam marcados mesmo que o app esteja sem internet na hora (a "Loja" é marcada de novo na próxima vez que a aba abrir).

**Se o banco não tiver a `0014`:** o app carrega o perfil como antes e trata o tutorial como já visto, para ninguém ficar preso.

### No código
| Arquivo | O quê |
| --- | --- |
| `src/app/tutorial.tsx` | A apresentação da conta nova (aberta pela regra do layout principal). |
| `src/app/(app)/apresentacao.tsx` | A mesma apresentação, pelo "Ver o tutorial" do Perfil. |
| `src/components/tutorial/Apresentacao.tsx` | As 4 telas, os textos, as bolinhas e os botões. |
| `src/components/tutorial/BanquisaParada.tsx` | A imagem da Banquisa da tela 4. |
| `src/components/tutorial/CartaoPrimeirosPassos.tsx` | O cartão da aba Focar. |
| `src/store/primeirosPassos.ts` | Busca a situação dos passos, comemora a recompensa e fecha o cartão. |
| `src/services/tutorial.ts` | Chamadas ao servidor (nenhuma lança erro: o tutorial nunca trava o app). |
| `src/services/auth.ts` | O perfil passa a trazer `tutorialVistoEm` e `passosDispensadosEm`. |

---

## 6. Tarefas de implementação
| # | Tarefa | Situação |
| --- | --- | --- |
| T1 | Banco: migration `0014` | Feito (aplicada) |
| T2 | Tela Tutorial com as 4 telas | Feito |
| T3 | Regra no layout principal | Feito |
| T4 | Cartão Primeiros passos | Feito |
| T5 | Marcar os passos | Feito (o servidor confere três pelos dados; o app marca a Loja) |
| T6 | "Ver o tutorial" no Perfil | Feito |
| T7 | Testes | Feito no emulador com uma conta nova de teste (@tutorial1): apresentação depois do login, "Bora focar!", cartão de 0 a 4 passos, atalho "Crie seu primeiro foco", Loja marcada ao abrir, recompensa de 10 moedas uma só vez, "Fechar" e "Ver o tutorial" no Perfil. As contas antigas ficaram marcadas como "já viu". Falta testar a conta nova pelo Google (ver [testes-pendentes.md](testes-pendentes.md)). |

---

## 7. Decisões (2026-12-22)
1. **Recompensa:** 10 moedas ao completar os 4 Primeiros passos, uma única vez.
2. **Passos:** só os 4; *"Dê +1 Ponto de Foco para um amigo"* ficou de fora (depende de um amigo focando ao mesmo tempo).
3. **Imagem da tela 4:** montada com a arte atual da Banquisa.

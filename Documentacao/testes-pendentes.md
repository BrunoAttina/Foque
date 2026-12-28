# Testes pendentes

Testes que ainda precisam ser feitos no app. Ao fazer um, marque com a data e o resultado, ou tire da lista.
Contas de teste: **@teste** e **@blambaa** (amigos entre si).

---

## Pontos de Foco entre amigos
Regras em [banquisa-do-foco.md](banquisa-do-foco.md), seção "Pontos de Foco de amigos". Os dois precisam estar focando ao mesmo tempo.

| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| P1 | **Quem mandou desiste e tenta de novo:** A dá +1 ponto para B; A desiste do foco, começa outro e tenta dar ponto para B de novo (B continua no mesmo foco). | Recusado: o balão mostra "Já deu ponto neste foco ✓", sem peixinho e sem aviso para B. B continua com só 1 ponto de A neste foco. | Pendente |
| P2 | **No próximo foco pode de novo:** depois do P1, B conclui o foco e começa outro; A dá ponto para B. | Aceito: "Ponto enviado ✓". | Pendente |
| P3 | **Quem mandou desistir não tira o ponto:** A dá +1 ponto para B e depois desiste do próprio foco; B conclui o dele. | B ganha o ponto: recompensa do foco + 1 ponto e + 1 moeda. | Pendente no app (conferido só pelo servidor) |
| P4 | **Quem recebeu desiste:** A dá ponto para B; B desiste. | B não ganha nada (0 pontos); o ponto de A não é contado. | Pendente no app (conferido só pelo servidor) |
| P5 | **Tela de resultado com pontos de amigos:** B conclui um foco depois de receber 1 ou mais pontos. | Ganhos = minutos + pontos recebidos, a mesma soma nas moedas, e a linha "🐟 Inclui +N pts que seus amigos te deram". Nível e barra de progresso batem com o servidor depois de sincronizar. | Pendente |
| P6 | **Vários amigos dando ponto** no mesmo foco (precisa de uma terceira conta). | Cartão "Pontos dos amigos" com uma linha por amigo, contador "+N", destaque verde no mais novo e a tela rolando. | Pendente |
| P7 | **Quem não está focando** tenta dar ponto (ex.: abre o app sem iniciar foco). | Não tem como pela tela; pelo servidor, recusado com "Você não está focando". | Conferido no servidor em 2026-12-02 |

---

## Banquisa do Foco
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| B1 | Amigo **conclui** o foco com a cena aberta. | A foca dele comemora e some aos poucos. | Pendente |
| B2 | **Mais de 12 amigos** focando. | 12 focas na cena e o aviso "+N focando". | Pendente (coberto só pelo teste da lógica) |
| B3 | **Passinhos à toa** das focas dos amigos. | De vez em quando andam um pouco e voltam ao cantinho. | Pendente |
| B4 | **Desempenho:** 12 focas num celular simples, foco de 60 min. | Sem travar e sem esquentar demais. | Pendente |

---

## Login com Google
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| G2 | **Conta nova pelo Google:** entrar pela primeira vez com uma conta Google que não tem cadastro. | Escolher o @, depois a apresentação do tutorial, depois a aba Focar com o cartão "Primeiros passos". | Pendente |
| G1 | Entrar com o Google usando o mesmo e-mail de uma conta de e-mail e senha (a do @blambaa; precisa entrar com essa conta Google no emulador). | Aviso "Contas unidas" e a mesma conta (pontos, amigos, moedas). | Login ok em 2026-12-27 pelo app da Play; falta confirmar o aviso e os dados mantidos |

---

## Tutorial
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| T1 | Conta nova conclui um foco **de verdade** no app (não pela API). | O passo "Conclua um foco" fica feito ao voltar para a aba Focar. | Pendente |
| T2 | Fechar o cartão com o "x" antes de completar, depois sair e entrar de novo. | O cartão não volta. | Pendente |
| T3 | Apresentação num celular maior (ex.: Medium_phone). | Telas sem cortes, com o Foque e a Banquisa no tamanho normal. | Pendente |

---

## Amizades
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| A1 | Aceitar e recusar pelos botões da tela de **notificações**. | O pedido some; quem pediu vê a resposta. | Pendente |
| A2 | **Cancelar** um pedido enviado. | O pedido some para os dois. | Pendente |

---

## Sem internet
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| O1 | Concluir um foco sem internet e voltar a ter conexão. | Os pontos aparecem na hora e são confirmados pelo servidor quando a conexão volta. | Pendente |
| O2 | Concluir um **foco diário** e apagar um foco de "uma vez" sem internet. | Fica pendente no aparelho e é enviado depois. | Pendente |
| O3 | Abrir as abas Amigos, Loja e Perfil sem internet. | Mensagens de erro com "Tentar de novo", sem travar. | Pendente |
| O4 | Tentar entrar com e-mail e senha e com o Google sem internet, no app instalado. | As duas mensagens pedem para verificar a conexão. | E-mail e senha: ok em 2026-12-28, no app de desenvolvimento. Falta com o Google |

---

## Preparação para a loja
| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| L1 | **Entrar com Google** no APK com o pacote novo (`com.attina.foque`), depois de criar o cliente Android no Google Cloud. | Entra normalmente. | ✅ ok em 2026-12-27, no app instalado pela Play, com duas contas Google |
| L2 | **Excluir a conta** de quem entrou com o Google. | Volta para a tela de entrada; entrar de novo com o Google cria uma conta nova, que pede o @. | Pendente (conta de e-mail e senha: ok em 2026-12-26) |
| L3 | **Passar de 12 h de foco** no mesmo dia. | O foco entra no histórico, sem pontos. | Conferido só no banco local em 2026-12-26 |
| L4 | **Esqueci minha senha até o fim:** pedir o código, digitar, criar a senha nova e entrar. Precisa do e-mail configurado no Supabase. | Entra na conta; a senha antiga não vale mais; outros aparelhos são desconectados. | OK em 2026-12-27, no APK release: e-mail recebido, código aceito, senha nova criada e entrada na conta. Falta conferir a saída nos outros aparelhos |
| L6 | **Criar conta com a confirmação de e-mail ligada:** criar, tentar entrar antes de confirmar, abrir o link e entrar. | Antes de confirmar, avisa para procurar o link; o link abre a página "E-mail confirmado"; depois entra normalmente. | OK em 2026-12-27 (e-mail, link, página e entrada). Falta tentar entrar antes de confirmar |
| L5 | **Sair no meio da troca de senha**, depois do código e antes de salvar. | Volta para o login, sem entrar na conta. | Pendente |
| L7 | **Janela de novidades:** abrir o app, fechar com e sem a caixa marcada, reabrir e mudar a versão. | Sem marcar, volta ao reabrir. Marcada, só volta na versão nova. | OK em 2026-12-28, no app de desenvolvimento. Falta ver numa conta nova (depois do tutorial) |
| L8 | **Tempos e tipos de foco**, depois de aplicar a migration `0017`: criar focos de 5 e 25 minutos e concluir um de 5. | Os dois são criados, a lista mostra o tipo e o foco concluído soma 1 em "Foca Ligeira". | OK em 2026-12-28, no app de desenvolvimento, com o banco real |
| L9 | **Conquistas por tipo de quem já usava o app**, depois da migration `0017`. | Aparecem na tela Conquistas com as moedas na carteira, sem destaque no próximo foco. | Contagem do histórico: ok no app em 2026-12-28. Conquista obtida e moedas: ok só no banco local |
| L10 | **Versão 1.0.0 do app** com a migration `0017` aplicada: criar e concluir um foco. | Continua funcionando como antes. | Criar, listar, apagar e ler conquistas: ok em 2026-12-28, repetindo as chamadas da 1.0.0 ao servidor. Falta concluir um foco no app 1.0.0 |

---

## Notificações e contagem na tela bloqueada (versão 1.1.0)
Ver [notificacoes.md](notificacoes.md) e [contagem-tela-bloqueada.md](contagem-tela-bloqueada.md). Os "OK" são de 2026-12-28, no emulador (Android 16), com o app de desenvolvimento.

| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| N1 | Bloquear a tela durante um foco e acender. | Aparece o tempo que falta, recolhido e aberto, sem corte, também no tema escuro e com letra 30% maior. | OK. Falta em celulares de outras marcas e com foco de 1 h ou mais |
| N2 | Desbloquear deslizando, com PIN e **tocando na notificação**. | O foco continua e a notificação some. | OK |
| N3 | Desbloquear, ir para outro app e voltar depois de 10 s. | O foco é perdido. | OK |
| N4 | Esconder o conteúdo das notificações na tela bloqueada. | Só "Foco em andamento" e o tempo. | OK |
| N5 | Deixar o foco acabar com a tela apagada e tocar no aviso. | O aviso aparece, e o app abre no resultado com os pontos. | OK. Sem a permissão de hora exata, atrasou 3min23. Com ela, o alarme fica marcado sem margem de atraso |
| N6 | Desistir do foco. | Nem contagem nem aviso de fim. | OK |
| N7 | Ligar o lembrete e sair da conta. | Avisos dia sim, dia não; sair apaga todos. | OK no agendamento. Falta ver o lembrete chegar |
| N8 | Receber Ponto de Foco durante o foco, com som ligado e no silencioso. | O som do peixe toca só com o som ligado. | Pendente: precisa de duas contas e de alguém ouvindo |
| N9 | Pedido de amizade, aceite e "amigo começou a focar". | Chegam no celular da outra pessoa, dentro dos limites. | Pendente: depende da migration `0019`, da função `enviar-avisos` e da chave do Firebase |

---

## Termos, denúncia e bloqueio
Ver [moderacao.md](moderacao.md).

| # | Teste | Resultado esperado | Situação |
| --- | --- | --- | --- |
| M1 | Abrir o app com uma conta antiga. | Aparece a tela de termos uma vez; depois de aceitar, o app abre normalmente. | OK em 2026-12-26 |
| M2 | Criar conta com e-mail, com e sem marcar o aceite. | Sem marcar, avisa e não cria. Marcando, cria e não pede os termos de novo. | OK em 2026-12-26 |
| M3 | Entrar com o Google numa conta nova. | Termos → escolher @ → tutorial. | Pendente |
| M4 | Bloquear um amigo e procurar um pelo outro nas duas contas. | Nenhum dos dois encontra o outro; a amizade some das duas listas. | OK em 2026-12-26 (no app com uma conta e pela API com a outra) |
| M5 | Desbloquear em Perfil → Pessoas bloqueadas. | A pessoa volta à busca, sem a amizade. | OK em 2026-12-26 |
| M6 | Denunciar com e sem "Bloquear também". | A denúncia aparece em `privado.denuncias_abertas`. | Envio com bloqueio: ok em 2026-12-26. Falta ver a denúncia no painel |

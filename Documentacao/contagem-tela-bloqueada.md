# Contagem na tela bloqueada

Com a tela bloqueada durante um foco, uma notificação mostra quanto tempo falta, com a foca ao lado. A pessoa acende a tela, vê o tempo e larga o celular de novo, sem desbloquear. Entra na versão 1.1.0.

## Como fica

| Situação | O que aparece |
|---|---|
| Recolhida (há outras notificações) | Tempo que falta, pontos, nome do foco e a foca pequena (nome comprido é cortado, os pontos não) |
| Aberta | Cartão azul com o nome do foco, o relógio grande, "+30 pts ao final" e a foca com a aparência em uso |
| Conteúdo escondido na tela bloqueada (escolha da pessoa no celular) | "Foco em andamento" e o tempo, sem o nome do foco |

- **Não faz som nem vibra.**
- **Tocar** abre o Foque, e o foco continua.
- **Sem botão.** Um botão de desistir na tela bloqueada seria tocado sem querer.
- Some quando a pessoa desbloqueia, desiste ou o tempo acaba. No fim, dá lugar ao aviso "Acabou o tempo do foco!".
- A foca Clássica aparece **sem a bola** na cabeça (pedido do dono). O Ninja usa a pose parada, de olhos abertos.
- Pode ser desligada em **Perfil → Notificações**. Depende da permissão de notificações do celular.

## Limites do Android

- **A moldura é do sistema.** Desde o Android 12, o app desenha só a parte de dentro. O topo com o ícone e o nome "Foque" sempre aparece, e o cartão colorido não vai até a borda.
- **Só o relógio anda sozinho.** Barra de progresso e foca animada exigiriam manter o app acordado, gastando bateria.
- **A fonte dos números é a do sistema.** O Android não carrega fontes do app em notificações.
- **Marcas diferentes mostram diferente.** Algumas abrem a notificação já recolhida.
- No Android 14 ou mais novo, a pessoa consegue dispensar a notificação. Ela volta no próximo bloqueio.

## Como funciona

- O módulo nativo `modules/foco-tela` já percebia a tela apagar. Agora, quando ela apaga durante um foco, ele mesmo mostra a notificação (`ContagemNotificacao.kt`), sem depender do JavaScript.
- `prepararContagem()` informa o foco ao módulo, em `src/app/(app)/sessao.tsx`; `cancelarContagem()` é chamada ao terminar, em `src/store/sessao.ts`.
- O relógio é um `Chronometer` em contagem regressiva, atualizado pelo sistema. `setTimeoutAfter` tira a notificação no fim, mesmo se o app tiver sido encerrado.
- Os desenhos ficam em `modules/foco-tela/android/src/main/res/`. As focas são geradas por `scripts/gerar-focas-contagem.py`. **Aparência nova na loja:** incluir no script e em `foca()`.

## Ideia para depois

- **Reta final:** nos últimos 2 minutos, o cartão fica laranja com "Quase lá! 👀". Ficou de fora porque a troca pode atrasar em celulares sem a permissão de hora exata.

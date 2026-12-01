# Amizades

Substitui o "seguir e ser seguido". Agora uma pessoa **pede amizade** a outra e, quando a outra **aceita**, as duas ficam **amigas**. A amizade vale nos dois sentidos.

**Status:** implementado. Migration `0011_amizades.sql` aplicada.

## Por que mudou
Seguir sem aprovação não combinou com o app: o Foque mostra o que a pessoa está focando e os pontos dela, e isso faz mais sentido entre amigos que se aceitaram. (Decisão do dono, 2026-11-30.)

## Como funciona
- **Pedir amizade:** na busca da aba Amigos ou no perfil de alguém, o botão **"Adicionar amigo"** envia o pedido. O botão vira **"Pedido enviado"**, e dá para cancelar enquanto ninguém respondeu.
- **Receber um pedido:** aparece nas **notificações de amizade**, com **Aceitar** e **Recusar**.
- **Aceitar:** as duas pessoas viram amigas na hora.
- **Recusar:** o pedido é encerrado. Quem pediu **recebe a resposta** nas notificações: "@fulano recusou seu pedido de amizade". Depois de uma recusa, dá para pedir de novo.
- **Resposta para quem pediu:** quem enviou o pedido também recebe uma notificação quando ele é **aceito**: "@fulano aceitou seu pedido de amizade".
- **Pedido cruzado:** se A pede para B e B, sem ver, também pede para A, os dois viram amigos na hora.
- **Desfazer amizade:** no perfil do amigo, **"Desfazer amizade"** (com confirmação). A outra pessoa não é avisada.
- Não dá para pedir amizade a si mesmo nem a quem já é amigo ou já tem pedido pendente.

## O que amigos veem um do outro
| Informação | Quem vê |
| --- | --- |
| @, foto (a foca em uso), nível de foco, conquistas | Qualquer usuário logado (como hoje) |
| Pontos de foco | Só amigos (antes: quem seguia) |
| "Focando agora" (tarefa e tempo) | Só amigos (antes: quem seguia) |

## Notificações de amizade
- Na aba **Amigos**, ao lado do título, um **botão de sino** com um **número em cima** (badge): a soma dos **pedidos recebidos esperando resposta** e das **respostas novas** aos pedidos que a pessoa enviou. Sem nada novo, o sino aparece sem número.
- O mesmo número aparece no ícone da aba **Amigos** no menu inferior, para a pessoa saber que há notificação sem abrir a aba.
- Tocar no sino abre a tela **Notificações de amizade**:
  - **Pedidos recebidos:** foto, @ e nível de quem pediu, com **Aceitar** e **Recusar**.
  - **Respostas:** "@fulano aceitou seu pedido de amizade" ou "@fulano recusou seu pedido de amizade", com a data. Ao abrir a tela, as respostas novas são marcadas como vistas (somem do número, mas continuam na lista por 30 dias).
- O número é atualizado ao abrir o app, ao abrir a aba Amigos e ao voltar das notificações. Não há notificação push (no celular, com o app fechado) por enquanto.

## Telas que mudam
| Tela | Antes | Depois |
| --- | --- | --- |
| **Amigos** (`amigos.tsx`) | Busca com "Seguir"; listas "Seguindo" e "Seguidores" | Título com o **sino de notificações**; "Focando agora" (amigos); busca com **"Adicionar amigo"** / "Pedido enviado" / "Aceitar" / "Amigos"; uma lista **"Amigos (N)"**, com nível, pontos e o selo "focando" |
| **Notificações de amizade** (`notificacoes.tsx`, nova) | — | Pedidos recebidos (Aceitar / Recusar) e respostas aos pedidos enviados |
| **Perfil** (`perfil.tsx`) | Números "Seguindo" e "Seguidores" | Um número só: **"Amigos"**. Tocar abre a aba Amigos |
| **Perfil de usuário** (`usuario/[username].tsx`) | "Seguir" / "Deixar de seguir"; pontos só para quem segue | **"Adicionar amigo"**, "Pedido enviado · Cancelar", "Aceitar" / "Recusar" ou "Amigos · Desfazer amizade"; pontos e "Focando agora" só para amigos |
| **Escolher o @** (`escolher-nome.tsx`) | "...te encontrar e te seguir" | "...te encontrar e te adicionar como amigo" |
| **Menu inferior** | — | Número de notificações no ícone da aba Amigos |

## Dados (migration `0011`)
Tabela nova **`amizades`**, uma linha por pedido:

| Campo | O que é |
| --- | --- |
| `id` | Identificador do pedido |
| `solicitante_id` | Quem pediu |
| `destinatario_id` | Quem recebeu |
| `status` | `pendente`, `aceita` ou `recusada` |
| `criada_em`, `respondida_em` | Datas do pedido e da resposta |
| `resposta_vista` | `false` até quem pediu ver a resposta (alimenta o número do sino) |

- Duas pessoas são **amigas** quando existe uma linha entre elas com `status = 'aceita'`, em qualquer direção.
- Só pode haver **um pedido pendente ou uma amizade** por par de pessoas.
- **RLS:** cada pessoa vê só os pedidos em que participa. Ninguém escreve direto na tabela: tudo passa pelas funções abaixo.

| Função | O que faz |
| --- | --- |
| `pedir_amizade(p_destinatario)` | Cria o pedido. Se o outro já tinha pedido, aceita os dois na hora. Recusa pedir a si mesmo, a um amigo ou repetir um pedido pendente. |
| `responder_amizade(p_pedido, p_aceitar)` | Só o destinatário, só pedido pendente. Aceita ou recusa. |
| `cancelar_pedido_amizade(p_pedido)` | Só quem pediu, só pedido pendente. Apaga o pedido. |
| `desfazer_amizade(p_amigo)` | Apaga a amizade entre os dois. |
| `marcar_respostas_vistas()` | Quem pediu marca as respostas como vistas. |
| `sao_amigos(a, b)` | Interna: usada pelas regras de acesso. |

**Regras de acesso que mudam:** `progress` (pontos) e `focos_ativos` ("Focando agora") passam a liberar a linha para **amigos**, no lugar de "quem segue".

## O que acontece com quem já se seguia
Na migration:
- **Quem se seguia nos dois sentidos** vira amigo direto.
- **Quem seguia sem ser seguido de volta** vira um **pedido de amizade pendente**, de quem seguia para quem era seguido. A outra pessoa decide se aceita.
- A tabela `follows` deixa de ser usada pelo app e pelas regras de acesso. Ela fica no banco até o APK antigo sair de circulação e depois será apagada.

## No app
- `src/services/amizades.ts`: lista amigos, pedidos e respostas; pede, responde, cancela e desfaz.
- `src/store/amizades.ts`: número de notificações (pedidos recebidos + respostas novas), usado pelo sino e pelo ícone da aba.
- `src/services/social.ts`: perde as funções de seguir; mantém a busca de pessoas, o nível público e os pontos.

## Em aberto
- **Notificação push** (com o app fechado) para pedidos e respostas.
- **Bloquear** uma pessoa para ela não poder pedir amizade de novo.
- Limite de pedidos por dia, se aparecer abuso.

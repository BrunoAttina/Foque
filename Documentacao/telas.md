# Telas e navegação

## Mapa de telas

### Sem login
| Tela | Objetivo | Status |
| --- | --- | --- |
| Entrar (`src/app/entrar.tsx`) | Login com e-mail e senha. O Foque recebe a pessoa com uma provocação. Botão **"Entrar com Google"** abaixo do principal, separado por "ou" (ver [login-google.md](login-google.md)). | Implementado |
| Cadastro (`src/app/cadastro.tsx`) | Criar conta com @, e-mail e senha. Pede para marcar o aceite dos termos e da idade mínima. Avisa se o @ estiver em uso e se é preciso confirmar o e-mail. Botão **"Entrar com Google"** abaixo do principal, separado por "ou" (ver [login-google.md](login-google.md)). | Implementado |
| Esqueci minha senha (`src/app/recuperar-senha.tsx`) | Abre pelo link abaixo da senha, no Entrar. Três etapas na mesma tela: e-mail → código recebido por e-mail → senha nova. Ao salvar, entra na conta e desconecta os outros aparelhos. | Implementado; falta configurar o e-mail no Supabase |
| Termos de Uso (`src/app/termos.tsx`) | Para quem está logado e ainda não aceitou os termos atuais (Google e contas antigas). Resumo das regras, caixa de aceite e "Sair da conta". Vem antes de escolher o @. Ver [moderacao.md](moderacao.md). | Implementado |
| Escolher @ (`src/app/escolher-nome.tsx`) | Para quem está logado sem @. Bloqueia o app até escolher. | Implementado |

### Abas (`src/app/(app)/(tabs)/`)
Barra inferior com 5 abas: Amigos, Focos, Focar, Foque e Loja. O botão central, elevado, é a aba Focar. O Perfil não tem botão na barra: abre pelo @ e pela foto do cabeçalho.

| Aba | Objetivo | Status |
| --- | --- | --- |
| Amigos (`amigos.tsx`) | Título com o **sino de notificações de amizade** (número de pedidos recebidos e respostas novas; abre a tela de notificações). Seção "Focando agora" com os amigos que estão focando (avatar, @, nível, tarefa, "faltam 12:34" ao vivo e barra). Encontrar pessoas pelo @, com **"Adicionar amigo"**, "Pedido enviado", "Aceitar" ou o selo "Amigos" em cada resultado. Lista **"Amigos (N)"** com nível, pontos e o selo "focando". As fotos são a foca que cada pessoa usa. Ver [amizades.md](amizades.md). | Implementado |
| Focos (`tarefas.tsx`, antes "Tarefas") | Título "Seus Focos". Cadastro com nome, **Duração** (botões de 5 a 60 min separados em Curto, Médio e Longo, e "Outro tempo" até 2 h) e **Depois de concluir** ("Apagar o foco" ou "Repetir todo dia"). A lista mostra "Uma vez", "Todo dia" ou "Todo dia · feito hoje"; dá para remover e focar direto. Ver [focos.md](focos.md). | Implementado |
| **Focar** (`index.tsx`, aba inicial) | Tela principal (sem escolha de tempo: a sessão dura o tempo do foco escolhido): fala do Foque, mascote, a lista "Tarefas que precisam do seu foco" com todos os focos cadastrados (toque para escolher; o ícone ao lado do título abre a aba Focos), Regra do Gelo Fino e o botão "Focar". Sem nenhum foco, no lugar da lista fica o cartão "Nenhum foco cadastrado" com o botão "Criar meu foco", e o Foque sugere uma ideia no balão. Sem cartão de nível: o nível já aparece no cabeçalho. Para conta nova, um cartão **"Primeiros passos"** no topo (criar um foco, concluir um foco, adicionar um amigo, conhecer a Loja; 10 moedas ao completar; "x" fecha). Ver [tutorial.md](tutorial.md). | Implementado |
| Foque (`foca.tsx`) | Espaço do mascote: o Foque animado na aparência escolhida, balão com dicas do roteiro (botão "Outra dica") e, abaixo, a **escolha da aparência** (Clássico, Bebê, Careca, Ninja, Princesa) em cartões com prévia. Ao trocar, o Foque comenta o visual novo. Só as aparências compradas podem ser escolhidas; as outras têm cadeado e levam à Loja. Cartão "Em breve" para a personalização (acessórios, cores). | Implementado (escolha de aparência); personalização pendente |
| Loja (`loja.tsx`) | Saldo de moedas, fala do Foque e as aparências à venda, com preço, "Faltam N moedas", "Usar" ou "Em uso". Compra com confirmação. Cartão "Em breve" para os acessórios. Ver [loja.md](loja.md). | Implementado (primeira versão) |
| Perfil (`perfil.tsx`, sem botão na barra) | Foto (a foca em uso), @, título, o número de **Amigos** (tocar abre a aba Amigos), cartão de nível, pontos, **Focos concluídos** (tocar abre o histórico), botão "Histórico de focos", buscar pessoas e sair. Abre pelo cabeçalho. | Implementado |

### Janela de novidades
Janela sobreposta às abas ao abrir o app (`src/components/JanelaNovidades.tsx`): o Foque acenando, a versão, o recado do período de testes, "O que mudou", a caixa **"Não mostrar de novo até a próxima atualização"** e o botão "Bora focar!".
- Sem marcar a caixa, volta na próxima abertura do app. Marcada, só volta quando a versão das novidades mudar. A escolha fica no aparelho.
- Não aparece no login nem antes dos termos, do @ ou do tutorial. O recado e a lista rolam; a caixa e o botão ficam fixos.
- Conteúdo em `src/domain/novidades.ts`. **A cada versão**, atualizar `versao` (igual à `version` do `app.json`) e `itens`.
- O recado fala em "período de testes": trocar antes do lançamento para o público.

### Telas que abrem por cima das abas (`src/app/(app)/`)
| Tela | Objetivo | Status |
| --- | --- | --- |
| Tutorial (`tutorial.tsx`) | Só para conta nova, logo depois de escolher o @: 4 telas com o Foque ("Eu sou o Foque. Vou te ajudar a focar 🦭", Regra do Gelo Fino, Pontos viram moedas, Foco é melhor em bando), bolinhas, "Pular", "Próximo" e "Bora focar!". A mesma apresentação abre pelo botão **"Ver o tutorial"** do Perfil (`apresentacao.tsx`). Ver [tutorial.md](tutorial.md). | Implementado |
| Sessão de foco (`sessao.tsx`) | A tela inteira **rola**. De cima para baixo: o **nome da tarefa** numa pílula pequena; o **cronômetro** num círculo, com o progresso num **anel verde em volta** que enche no sentido horário, como um relógio; a fala do Foque; a **Banquisa do Foco** na largura toda (a foca do usuário e as dos amigos focando agora; tocar numa foca abre um balão com @, nível, tarefa, tempo e "Dar +1 ponto 🐟"; um botão esconde a cena e volta o mascote, com "Ver a banquisa · N focando"); o cartão **"Pontos dos amigos"** com os Pontos de Foco recebidos neste foco (valem se o foco for concluído; o cronômetro já mostra a recompensa com eles, ex.: "+31 pts ao final"); e, no fim, as regras ("Pode bloquear a tela.", "Não saia nem feche o app...") à esquerda e o botão **Desistir** à direita. Aviso "@x te deu +1 ponto de foco!" no topo quando chega um ponto. Sair do app cancela. O botão voltar e "Desistir" abrem a confirmação **"Desistir do foco?"** ("Se desistir agora, você perde o foco e não ganha pontos.", com "Continuar focando" e "Desistir"); confirmando, encerram como desistência. Ver [banquisa-do-foco.md](banquisa-do-foco.md). | Implementado |
| Resultado (`resultado.tsx`) | "Parabéns pelo foco!" e o botão "Foque mais!", ou **"Você perdeu o foco"** e "Tentar de novo". Quando a pessoa desiste ou sai do app, **não aparece o cartão de nível** (nível e barra de progresso). Na conclusão, o cartão de nível mostra os pontos e as moedas ganhos (em texto pequeno) junto da barra de progresso: **azul** para os pontos que a pessoa já tinha e **verde** para os ganhos neste foco (sem legenda). Não há a frase "Sessão concluída! Você ganhou...". Sem a frase "Rumo a ...". Avisa quando sobe de nível. Se amigos deram pontos, mostra "🐟 Inclui +N pts que seus amigos te deram". | Implementado |
| Histórico de focos (`historico.tsx`) | Os focos concluídos, do mais recente para o mais antigo, agrupados por dia ("Hoje", "Ontem", "Quarta, 12 de nov.") com o total de minutos do dia. Cada linha: emoji, nome, horário de início e fim, duração e pontos. Carrega 30 por vez ("Ver mais antigos"). Abre pelo Perfil. | Implementado |
| Conquistas (`conquistas.tsx`) | Todas as conquistas de uma pessoa: por tipo de foco, por tarefa (nível, contagem e barra até o próximo) e fixas por categoria. Do usuário logado, mostra também as que faltam, em cinza, com o progresso. Abre pelo "Ver todas" da seção Conquistas do Perfil ou do perfil de outro usuário. Ver [conquistas.md](conquistas.md). | Implementado |
| Notificações de amizade (`notificacoes.tsx`) | Abre pelo sino da aba Amigos. **Pedidos recebidos** (foto, @, nível, Aceitar / Recusar) e **Respostas** aos pedidos enviados ("@fulano aceitou" / "@fulano recusou seu pedido de amizade"). Ao abrir, as respostas novas ficam vistas. | Implementado |
| Perfil de usuário (`usuario/[username].tsx`) | @, foto, nível e conquistas (para todos); pontos e cartão "Focando agora" só para amigos. Botão conforme a relação: **"Adicionar amigo"**, "Pedido enviado · Cancelar", "Aceitar" / "Recusar" ou "Amigos" com **"Desfazer amizade"** (com confirmação). No fim, **"Denunciar"** e **"Bloquear"**. | Implementado |
| Denunciar (`denunciar.tsx`) | Abre pelo perfil da pessoa. Motivo, texto opcional e "Bloquear também". Ver [moderacao.md](moderacao.md). | Implementado |
| Notificações (`avisos.tsx`) | Abre pelo Perfil. Liga e desliga cada aviso e o som do peixe, e escolhe o horário do lembrete. Se a permissão foi negada, mostra como ligar. Ver [notificacoes.md](notificacoes.md). | Implementado |
| Pessoas bloqueadas (`bloqueados.tsx`) | Abre pelo Perfil. Lista com "Desbloquear". | Implementado |
| Excluir conta (`excluir-conta.tsx`) | Abre pelo fim do Perfil. Mostra o que some, pede para digitar o próprio @ e confirma. Apaga tudo na hora. | Implementado |
| Perguntas iniciais | O Foque coleta profissão e rotina do usuário. | Rascunho |

## Fluxo de navegação
1. Sem login: **Entrar** ↔ **Cadastro**.
2. Logado sem aceitar os termos: **Termos de Uso**. Depois, sem @: **Escolher @**.
3. Logado com @: abas, começando em **Focar**.
4. **Focar** (ou **Focos**) → **Sessão de foco** → **Resultado** → volta para a aba de origem.
5. **Amigos** → "Adicionar amigo" direto na busca, ou tocar em alguém (na busca, na lista de amigos ou em "Focando agora") → **Perfil de usuário** (onde também dá para desfazer a amizade).
6. **Amigos** → sino → **Notificações de amizade** → Aceitar / Recusar.
6. **Perfil** → "Encontrar amigos" → aba **Amigos**.

O redirecionamento é feito no layout raiz (`src/app/_layout.tsx`) com `Stack.Protected`.

*Pendente: onde encaixar as perguntas iniciais no primeiro acesso.*

## Design
O visual segue o design system "Glacial Focus Game" ([design.md](design.md)). Os tokens (cores, fontes, espaçamentos, raios e sombras) ficam em `src/theme/index.ts`. Componentes base em `src/components/`:

| Componente | Uso |
| --- | --- |
| `Botao` | Botão "3D chunky": face colorida sobre base em relevo, que afunda ao tocar. Variantes primário, acento, secundário e perigo. |
| `Campo` | Campo de texto em "placa de gelo", com rótulo em caixa alta. |
| `AreaComTeclado` | Base de toda tela com campo de texto. Encolhe a área rolável quando o teclado abre, para o campo e os botões não ficarem embaixo dele. Desconta sozinha a altura do cabeçalho. **Toda tela nova com `Campo` deve usar.** |
| `Chip` | Pílula com ícone ou emoji (atalhos de missão). |
| `CabecalhoApp` | Cabeçalho das abas: "Nv.N" com a barra de progresso até o próximo nível ("1 pt / 30 pts"), o saldo de moedas (tocar abre a Loja); o @ e o avatar são clicáveis e levam ao Perfil. |
| `CartaoNivel` | "Nível 4: Foca Ártica", com a barra até o próximo nível. Usado no Perfil, no Resultado e no Perfil de usuário. No Resultado recebe `ganhos` (pontos e moedas da sessão, barra em duas cores) e `semProximoTitulo` (esconde "Rumo a ..."). |
| `SeloConquista` | Selo redondo de uma conquista: ícone sobre a cor da categoria ou do nível; cinza com cadeado se ainda falta. |
| `ResumoConquistas` | Seção "Conquistas" do Perfil e do perfil de outro usuário: as 6 mais recentes e "Ver todas". |
| `OpcaoTempo` | Botão de duração em "bloco de gelo": minutos e pontos. Usado no cadastro da aba Focos. |
| `BalaoFala` + `Mascote` | Fala do Foque com a ponta apontando para a foca. |
| `BarraProgresso` | Cápsula espessa, preenchimento menta. |
| `LinhaPessoa`, `Avatar` | Listas de pessoas e ranking. |

**Mascote:** GIF animado do Foque (`expo-image`) com um brilho pulsando por trás. `Mascote` recebe o `estado` (momento) e usa a aparência da conta. Ver [aparencia-foque.md](aparencia-foque.md).

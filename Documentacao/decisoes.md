# Registro de decisões

Formato: data, decisão, motivo. Decisões em aberto ficam na seção final.

## Decisões tomadas
| Data | Decisão | Motivo |
| --- | --- | --- |
| 2026-11-07 | Usar Expo development build (`expo-dev-client`) em vez do Expo Go. | Permite módulos nativos fora do Expo Go. |
| 2026-11-07 | Documentação do projeto em `Documentacao/`. | Centralizar o planejamento em arquivos Markdown. |
| 2026-11-07 | Ao sair do app, o timer é encerrado. O app não bloqueia outros aplicativos. | Evita recursos nativos complexos de bloqueio e a permissão especial exigida no iOS. A regra é simples de entender. |
| 2026-11-07 | O assistente se chama Foque, igual ao nome do app. | Simplifica a marca e a comunicação. |
| 2026-11-07 | Recompensa por gamificação, com "Pontos de foco" e "Nível de foco". | Dá progressão visível sem depender de recompensas externas. |
| 2026-11-07 | 1 ponto de foco por minuto completo de sessão concluída. Sessões canceladas dão 0. | Regra simples e previsível para o usuário. |
| 2026-11-07 | Progressão de níveis: pontos totais para o nível N = `15 × N × (N − 1)` (ajustado em 2026-11-09; antes era `30 × N × (N − 1)`, com 60 pontos para o nível 2). | Início rápido e avanço mais longo com o tempo. O nível 2 com 30 pontos dá retorno já na primeira sessão longa. Ver [requisitos.md](requisitos.md). |
| 2026-11-07 | Autenticação com Supabase Auth, com e-mail e login social (Google e Apple). | Serviço integrado ao banco de dados. A Apple exige o "Sign in with Apple" quando o app oferece outro login social. |
| 2026-11-07 | Banco de dados no Supabase. | Solução de backend e banco de dados na nuvem, escolhida pelo projeto. |
| 2026-11-07 | Foque com roteiro fixo de perguntas e sugestões no MVP. | Gratuito, previsível e funciona offline. A geração por IA fica para depois. |
| 2026-11-07 | Publicar em Android e iOS. Desenvolver e testar primeiro no Android. | Não há Mac nem iPhone disponíveis agora. O iOS será testado quando houver um iPhone. |
| 2026-11-07 | Onda (streak) fica registrada como ideia futura. | Fora do MVP, para desenvolver depois. |
| 2026-11-07 | Mecânica validada no Dev Client (Android): sair do app cancela a sessão e não dá pontos. | Tela de teste em `App.tsx` confirmou que o `AppState` detecta a saída e cancela o timer. |
| 2026-11-07 | Adotar Expo Router para a navegação. | Pedido pelo `AGENTS.md`. Melhor fazer a migração antes das telas de login e cadastro. |
| 2026-11-07 | Estado com Zustand. | Simples e combina com persistência local. Escolha delegada ao assistente de desenvolvimento. |
| 2026-11-07 | Fila offline com `expo-sqlite`. | Armazenamento confiável para sessões que precisam ser enviadas depois. |
| 2026-11-07 | Pontos e níveis calculados no servidor, por funções do Supabase. | Impede alteração de pontos pelo celular. As funções serão criadas junto com o desenvolvimento. |
| 2026-11-07 | Aceitar o risco do relógio do celular no MVP. | Não há solução simples e a chance de abuso é baixa nesta fase. |
| 2026-11-08 | Cada conta tem um nome de usuário (@) único, escolhido no cadastro. | Identidade pública para a parte social, como em uma rede social. |
| 2026-11-08 | Usuários podem seguir uns aos outros, sem aprovação. Quem segue vê nível e pontos de foco da pessoa. | Mecânica social pedida para o produto. Seguir sem aprovação é mais simples para começar. |
| 2026-11-08 | O @ é visível para qualquer usuário logado; nível e pontos, só para quem segue (e para o próprio usuário). | Permite buscar pessoas sem expor o progresso para quem não segue. Aplicado com RLS no Supabase. |
| 2026-11-08 | Começar pelo login com e-mail e senha. Google e Apple depois. | O login social exige configurar credenciais nos consoles do Google e da Apple e deep links. |
| 2026-11-08 | Esquema do banco versionado em `supabase/migrations/`, aplicado pelo SQL Editor. | Mantém o histórico do banco no repositório sem precisar da CLI do Supabase agora. |
| 2026-11-08 | Sessões registradas pela função `registrar_sessao`, com UUID gerado no aparelho. | Os pontos são calculados no servidor, e reenviar a mesma sessão pela fila offline não duplica pontos. |
| 2026-11-08 | O servidor rejeita sessão concluída mais curta que a duração, sobreposta a outra, no futuro ou com mais de 48 h. | Reduz o abuso por manipulação do relógio ou chamadas forjadas, sem serviço de tempo externo. |
| 2026-11-08 | Sessões canceladas também são registradas, com 0 pontos. | Guarda o histórico completo para estatísticas futuras. |
| 2026-11-08 | Tarefas salvas no Supabase como uma lista que continua de um dia para o outro, até a pessoa remover. | Mais simples para o MVP. Tarefas por data ou recorrentes ficam para depois. |
| 2026-11-08 | Tarefas com cópia local para leitura offline; criar e remover exigem conexão. | Focar funciona sem internet. Uma fila offline para tarefas daria mais trabalho, e as sessões, que valem pontos, já têm a delas. |
| 2026-11-08 | Visual pelo design system "Glacial Focus Game" (`design.md`), com tokens em `src/theme/`. Fontes Outfit e Plus Jakarta Sans; ícones Material. | Dar personalidade ao app, a partir do mockup aprovado. |
| 2026-11-08 | Navegação com 5 abas: Ranking, Tarefas, Focar (central e inicial), Foca (hoje "Foque") e Perfil. A lista "Seguindo" virou o Ranking. | Segue o mockup. O ranking entre quem você segue dá sentido competitivo à parte social. |
| 2026-11-08 | Na tela Focar, a duração da sessão é escolhida no "Tempo de Foco" (15/30/45/60 min ou a duração da tarefa). Em 2026-11-14: o nome era "tempo de mergulho", a opção de 25 min virou 30, "Missão atual" virou a lista "Tarefas que precisam do seu foco" e o botão virou "Focar". | Segue o mockup, com os textos ajustados pelo dono. A duração da tarefa vira a sugestão inicial. |
| 2026-11-08 | Títulos de nível (proposta): Filhote de Foca, Foca Curiosa, Foca Nadadora, Foca Ártica, Caçadora de Peixes, Guardiã do Gelo, Mergulhadora Profunda, Foca Polar, Mestre do Gelo e Lenda Glacial (10+). | O mockup usa "Nível 4: Foca Ártica". Podem ser trocados em `src/domain/niveis.ts`. |
| 2026-11-08 | Personalidade do Foque: exigente e sarcástica, mas torcendo pela pessoa. Falas em `src/domain/mensagens.ts`. | Tom do mockup ("Ou vai abrir o TikTok de novo, humano? 👀"). |
| 2026-11-08 | Não mostrar no app dados que ainda não existem (Onda/streak e "peixes" do mockup). | A Onda continua como ideia futura; os chips entram quando a mecânica existir. |
| 2026-11-09 | **Bloquear a tela não quebra o gelo.** Só sair do app cancela a sessão. Se o tempo acabar com a tela bloqueada, a sessão é concluída; se a pessoa desbloquear e não voltar direto ao Foque (mais de 4 s), é cancelada. | Bloquear o celular é justamente largá-lo. O que indica falta de foco é usar o celular com a sessão rodando. |
| 2026-11-09 | Detecção por módulo nativo local `modules/foco-tela`: no Android, ouve "tela apagou" e "celular desbloqueado" e informa se a tela está acesa. Regras em `src/domain/bloqueio.ts`. | O `AppState` do React Native fica "background" tanto ao bloquear quanto ao apertar home; só o nativo diferencia. |
| 2026-11-12 | **Aparência do Foque:** a pessoa escolhe a aparência na aba Foque (Clássico, Bebê, Careca, Ninja, Princesa). A padrão é a Clássica. Todas liberadas por enquanto. | Pedido do produto, aproveitando as artes animadas já feitas. Liberar tudo é mais simples; desbloqueio por nível pode vir depois. |
| 2026-11-12 | Mascote em GIF animado com `expo-image`, um GIF por aparência e momento (parada, acenando, focando, comemorando, triste), em `assets/foque/`. | O `Image` do React Native não anima GIF no Android sem configuração extra; o `expo-image` anima nas duas plataformas. Exige nova build nativa. |
| 2026-11-12 | A aparência escolhida fica salva só no aparelho, por conta. | Sem migration nova agora. Levar para o Supabase quando os amigos puderem ver a foca de cada um. |
| 2026-11-08 | A aba Ranking virou **Amigos**: busca pelo @ com botão Seguir na própria lista e a lista de quem você segue. A tela separada "Buscar pessoas" foi removida. | Concentrar a parte social em um lugar e seguir alguém em um toque. |
| 2026-11-13 | **Status "Focando agora":** quem segue a pessoa vê se ela está focando, em que tarefa, há quanto tempo e quanto falta. Aparece no topo da aba Amigos e no perfil. Ver [status-de-foco.md](status-de-foco.md). | Pedido do produto, para gerar interação de rede social. A aba Amigos deixa de servir só para buscar e seguir. |
| 2026-11-13 | Tabela `focos_ativos` (migration `0004`), uma linha por usuário, lida por quem segue (RLS igual ao `progress`). Escrita só pelas funções `iniciar_foco` e `encerrar_foco`, `security definer`. | Mesmo padrão de `progress` e `focus_sessions`: o app não grava direto nas tabelas. |
| 2026-11-13 | `inicio` e `fim_previsto` vêm do relógio do servidor. | Evita depender do relógio do celular de quem foca. |
| 2026-11-13 | Linha com `fim_previsto` no passado conta como encerrada; as consultas filtram `fim_previsto > now()`. `registrar_sessao` também apaga a linha, por garantia, mas só se o `inicio` dela for anterior ou igual ao fim da sessão registrada (uma sessão antiga da fila não apaga o status de um foco novo). | Cobre app fechado à força e falta de internet no fim, sem rotina de limpeza no servidor. |
| 2026-11-13 | Publicar e encerrar o status rodam em segundo plano e nunca quebram a sessão. | Focar continua funcionando sem internet; só o status deixa de aparecer. |
| 2026-11-13 | Tempo decorrido e restante calculados no aparelho de quem vê; lista recarregada ao abrir a aba Amigos e a cada 30 s. | Simples e sem custo extra. Supabase Realtime fica como melhoria futura. |
| 2026-11-13 | O nome da tarefa fica visível para os seguidores. | Mostra no que o amigo está focando, que é o que gera conversa. A opção de esconder fica em aberto. |
| 2026-11-13 | **Moedas:** cada ponto de foco ganho dá 1 moeda. Pontos só acumulam (nível); moedas são gastas. Quem já tinha pontos começou com o mesmo número de moedas. | Dá um uso para o foco além do nível, sem tirar o progresso de quem gasta. |
| 2026-11-13 | **Loja** no menu inferior, no lugar do Perfil. O Perfil abre pelo @ e pela foto do cabeçalho. | O Perfil tinha dois caminhos; a loja precisava de um lugar de destaque. |
| 2026-11-13 | A loja vende as aparências do Foque: Bebê 30, Careca 60, Ninja 100, Princesa 100 moedas. Clássico grátis. A escolha entre as compradas continua na aba Foque. | Primeira versão, para o dono avaliar. Preços no banco (`loja_itens`), fáceis de mudar. |
| 2026-11-13 | Saldo, preços e compras ficam no servidor (`carteiras`, `loja_itens`, `compras`; função `comprar_item`). O saldo fica fora de `progress`. | Impede alterar moedas pelo celular. Os seguidores leem `progress`, e o saldo é particular. |
| 2026-11-14 | **Foto de perfil = a foca em uso.** A aparência passa a ficar também no servidor (`profiles.aparencia`, migration `0006`), visível para qualquer usuário logado, como o @. Só muda pela função `definir_aparencia`, que exige a Clássica ou uma aparência comprada. | Os amigos veem a foca de cada um. A validação no servidor impede usar uma aparência não comprada. |
| 2026-11-14 | **Seguidores:** o Perfil mostra os números de seguindo e de seguidores; tocar abre a aba Amigos com a lista aberta. Na aba Amigos, "Seguindo" e "Seguidores" ficam recolhidas, em cartões com quantidade, "Ver lista" e seta. | Pedido do dono: ver quem segue e quantos, deixando claro que as listas abrem. |
| 2026-11-14 | **O nível de foco é público; os pontos, não.** A função `niveis_de` (migration `0007`) devolve só o nível de qualquer usuário. Os pontos (`progress`) seguem visíveis só para quem segue a pessoa. Substitui a decisão anterior, em que o nível de um seguidor só aparecia se o usuário também o seguisse. | Pedido do dono: ver o nível de todos na aba Amigos. A conta do nível fica repetida no SQL e em `src/domain/pontos.ts`: mudar nos dois. |
| 2026-11-14 | O Foque Careca passa de 60 para 30 moedas, igual ao Bebê (migration `0008`). | Pedido do dono. |
| 2026-11-14 | O "Tempo de Foco" da tela Focar tem só as opções fixas (15/30/45/60 min). A duração cadastrada no foco não vira mais opção extra (era de onde vinha o "25 min"): a tela marca a opção mais próxima. | Pedido do dono: remover a opção de 25 min. |
| 2026-11-14 | **Durações fixas:** um foco só pode ter 15, 30, 45 ou 60 minutos, também no cadastro (antes era um número livre de 1 a 240). A migration `0009` levou os focos antigos para a opção mais próxima. | Pedido do dono, para o cadastro bater com o "Tempo de Foco" da tela Focar. |
| 2026-11-14 | **Foco de uma vez ou diário:** no cadastro, a pessoa escolhe se o foco é apagado ao ser concluído ou se repete todo dia. O padrão é apagar. Os focos que já existiam viraram diários. | Pedido do dono: hábitos como "ler 30 minutos por dia". Os antigos viraram diários para não sumirem sem aviso. |
| 2026-11-14 | O foco diário guarda só o dia da última conclusão (`concluida_em`), e "hoje" é o dia do aparelho. Quem apaga ou marca é o app, ao concluir a sessão; sem internet, fica pendente no aparelho. | Simples e funciona offline. Histórico e sequência de dias ficam para depois. |
| 2026-11-14 | **Tela de resultado:** os pontos e as moedas ganhos ficaram menores e entraram no cartão de nível, junto da barra. A barra tem duas cores: azul para o que a pessoa já tinha no nível e verde para o que ganhou neste foco. Se o foco fez subir de nível, a barra do nível novo é toda verde. A frase "Rumo a ..." saiu dessa tela (continua no Perfil). | Pedido do dono: ver de relance quanto o foco acrescentou ao progresso. |
| 2026-11-14 | Na tela de resultado de um foco concluído, saíram a frase "Sessão concluída! Você ganhou..." e a legenda das cores da barra. | Pedido do dono: o cartão já mostra os pontos e as moedas. |
| 2026-11-19 | **Sem "Tempo de Foco" na tela Focar.** A sessão dura o tempo cadastrado no foco. Os botões com tempo e pontos foram para o cadastro da aba Focos, no lugar dos botões simples. Substitui as decisões anteriores sobre o "Tempo de Foco". | Pedido do dono: não fazia sentido escolher o tempo depois de escolher o foco, que já tem duração. |
| 2026-11-19 | **Histórico de focos no Perfil:** tela própria (`historico.tsx`), aberta pelo botão "Histórico de focos" e pelo número de focos concluídos. Mostra só os concluídos, agrupados por dia. Usa a tabela `focus_sessions`, sem migration nova. | O Perfil já mostrava o número de sessões; é onde a pessoa olha o próprio progresso. As abas Focos e Focar são para o que falta fazer. |
| 2026-11-19 | **Conquistas de Foco** (migration `0010`): 12 fixas e personalizadas por foco em 7 níveis, 10 moedas cada, visíveis para qualquer usuário logado e retroativas. O servidor confere por gatilhos após cada sessão concluída e cada compra, sem mudar `registrar_sessao` e `comprar_item`. As retroativas entram como vistas (sem destaque). Ver [conquistas.md](conquistas.md). | Pedido do dono. Os gatilhos evitam reescrever as funções de sessão e de compra. |
| 2026-11-19 | **Ícone do app:** a foca Clássica sobre fundo azul-gelo com flocos, com versões adaptativa e monocromática para o Android. Arte em `arte-foque/artes-gerais/icone/`. Ver [design.md](design.md#ícone-do-app). | Substitui o ícone padrão do modelo do Expo. |
| 2026-11-30 | **Moedas no cabeçalho:** o saldo aparece no topo de todas as abas, junto da barra de nível, e leva à Loja. | Pedido do dono. |
| 2026-11-30 | **Amizades no lugar de seguir.** Uma pessoa pede amizade, a outra aceita ou recusa; aceito, as duas viram amigas (nos dois sentidos). Pontos e "Focando agora" passam a ser só para amigos. Quem pediu é avisado se o pedido foi aceito ou recusado. Substitui as decisões anteriores sobre seguir e seguidores. Ver [amizades.md](amizades.md). | Pedido do dono: seguir sem aprovação não combinou com o app. |
| 2026-11-30 | **Notificações de amizade** num sino na aba Amigos, com número (pedidos recebidos + respostas novas), repetido no ícone da aba. Sem push por enquanto. | Pedido do dono. O número no ícone da aba avisa sem precisar abrir a aba. |
| 2026-11-30 | **Migração de quem se seguia:** quem se seguia nos dois sentidos vira amigo; quem seguia sem ser seguido de volta vira pedido pendente. A tabela `follows` fica sem uso até o APK antigo sair de circulação. | Ninguém perde as relações que já tinha, e quem só era seguido decide se aceita. |
| 2026-11-30 | **Entrar com Google** (Android) com a biblioteca nativa `@react-native-google-signin/google-signin` e `signInWithIdToken` do Supabase, sem navegador. Conta nova escolhe o @ na tela que já existia. | Login mais rápido; a janela de contas do próprio Android é mais simples que o navegador. |
| 2026-11-30 | **Mesmo e-mail = mesma conta:** o Supabase une a identidade Google à conta de e-mail e senha, e o app avisa "Contas unidas". | Decisão do dono. |
| 2026-11-30 | O config plugin da biblioteca do Google **não** vai no `app.json` enquanto o app for só Android: sem opções, ele ativa a variante do Firebase e quebra a build. | A parte nativa do Android entra pela ligação automática. |

## Decisões em aberto
- **Geração do roteiro por IA:** avaliar depois do MVP, considerando custo por uso, internet e privacidade.
- **Conta Apple Developer:** a publicação na App Store exige uma conta paga, com custo anual. Confirmar quando contratar.
- **Biblioteca de estilização**, se necessária.
- **Envio da fila offline:** como tratar erros, tentativas e duplicidade ao enviar sessões.
- **Confirmação de e-mail:** o Supabase exige confirmação por padrão. O link de confirmação redireciona para a "Site URL" do projeto, que ainda não aponta para o app. Decidir se mantém a confirmação (e configura o deep link) ou desliga durante o desenvolvimento.
- **Privacidade social:** perfil privado com aprovação, bloqueio e remoção de seguidores.
- **Bloqueio de tela no iOS:** o módulo `foco-tela` ainda não detecta bloqueio no iOS; lá, ir para segundo plano continua cancelando. Resolver quando houver iPhone para testar.
- **Sessão longa com a tela bloqueada:** o Android pode encerrar o app em segundo plano para liberar memória; hoje a sessão em andamento fica só na memória e seria perdida. Avaliar salvar a sessão ativa no aparelho.
- **"Peixes" do mockup:** o cabeçalho do mockup tem um terceiro contador (🐟 85) sem mecânica definida.
- **Personalização do Foque:** acessórios e cores. Os acessórios serão vendidos na loja. Ver [aparencia-foque.md](aparencia-foque.md) e [loja.md](loja.md).
- **Loja:** preços definitivos, melhorias de layout e novos tipos de item, depois de avaliar a primeira versão.
- **Privacidade do status de foco:** opção de esconder o status "Focando agora" ou só o nome da tarefa. Ver [status-de-foco.md](status-de-foco.md).
- **Interação com quem está focando:** reagir ou mandar um incentivo ("🐟"), e notificação quando um amigo começa a focar.
- **Realtime no status de foco:** trocar a recarga a cada 30 s pelo Supabase Realtime.
- **Status preso depois de cancelar offline:** se a pessoa cancela sem internet, os amigos a veem "focando" até o `fim_previsto` ou até a fila enviar a sessão. Avaliar se é aceitável.
- **Relógio de quem vê:** o tempo restante é calculado com o relógio do aparelho de quem vê, comparado a horários do servidor. Um relógio adiantado ou atrasado mostra o tempo errado.
- **Tamanho das artes:** os GIFs somam ~33 MB no app. Avaliar comprimir as artes ou baixar as aparências sob demanda. Os WebP animados da pasta de artes têm bordas mais suaves, mas são maiores (~43 MB).

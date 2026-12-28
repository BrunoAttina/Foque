# Publicação na Google Play

> **Status:** plano revisado (2026-12-26), com todas as decisões tomadas. Em implementação. A conta de desenvolvedor na Play Console já foi criada e paga.

Este documento lista tudo o que falta para o Foque sair na Google Play, em que ordem fazer e quem faz cada parte.

---

## 1. Visão geral

| # | Etapa | Quem faz | Situação |
| --- | --- | --- | --- |
| 1 | Conta de desenvolvedor na Play Console | Bruno | ✅ feito |
| 2 | Criar o app na Play Console | Bruno | ✅ (2026-12-26) |
| 3 | Ajustes no app para a loja: nome, versão, AAB, chave de assinatura | Claude | ✅ chave de envio criada e AABs gerados em 2026-12-27: versionCode 2 (enviado ao teste interno), 3 (teste fechado) e, em 2026-12-28, 4 (versão 1.0.1, para atualizar o teste fechado) |
| 4 | Excluir a conta pelo app e pela web | Claude (o Bruno aplica a migration) | ✅ (2026-12-26) |
| 5 | Correções de segurança | Claude (o Bruno aplica a migration) | ✅ migration `0015` aplicada e confirmação de e-mail ligada (2026-12-27) |
| 5b | Termos de uso, denunciar e bloquear (5.7) | Claude (o Bruno aplica a migration) | ✅ migration `0016` aplicada (2026-12-26) |
| 6 | Política de privacidade publicada num link | Claude escreve e o Bruno publica | ✅ no ar (2026-12-26): https://brunoattina.github.io/Foque/privacidade.html |
| 7 | Login com Google funcionando para qualquer pessoa | Bruno (Google Cloud) | ✅ testado no app instalado pela Play (2026-12-27) |
| 8 | Supabase pronto para usuários de verdade | Bruno (painel do Supabase) | ✅ envio de e-mail, modelos em português, Site URL e confirmação de e-mail ligada e testada (2026-12-27). Antes do lançamento, rever o serviço de envio (item 8) |
| 9 | Página da loja: textos, ícone e imagens | Claude prepara e o Bruno revisa e envia | ✅ textos, ícone, imagem de destaque e as 6 capturas da pasta `loja/` enviados pelo Bruno (2026-12-27) |
| 10 | Formulários da Play Console | Bruno, com o roteiro deste documento | em andamento |
| 11 | Teste fechado: 12 testadores por 14 dias | Bruno e os testadores | em andamento: faixa Alpha criada e 20 testadores cadastrados em 2026-12-27; falta enviar o link a eles |
| 12 | Pedir o acesso de produção e publicar | Bruno | a fazer |

A etapa mais demorada é a **11**. A Google exige que contas pessoais novas façam um teste fechado com pelo menos **12 testadores** usando o app por **14 dias seguidos** antes de publicar para todo mundo. As etapas 3 a 8 precisam estar prontas antes do teste começar, para que os testadores usem o app como ele vai ser publicado.

---

## 2. Criar o app na Play Console (Bruno)

Em **Play Console → Criar app**:

- **Nome do app:** Foque
- **Idioma padrão:** Português (Brasil)
- **App ou jogo:** App
- **Gratuito ou pago:** Gratuito. Não dá para mudar depois de publicado.
- Marcar as declarações (políticas do programa e leis de exportação dos EUA).

O **nome do pacote** (`com.attina.foque`) fica preso ao app no primeiro envio e nunca mais muda.

---

## 3. Ajustes no app para a loja (Claude)

### 3.1 Nome que aparece no celular
- Hoje o `app.json` tem `"name": "foque"`, com minúscula, e esse é o nome que aparece embaixo do ícone.
- Trocar para **"Foque"**.

### 3.2 Versão
A loja usa dois números:
- **versão** (`version`), que a pessoa vê: começa em `1.0.0`;
- **código da versão** (`versionCode`), um número inteiro que precisa subir a cada envio.

- O `versionCode` fica no `app.json` (`android.versionCode`), começando em `1`.
- O roteiro de build (3.3) **aumenta o número sozinho** antes de gerar o arquivo da loja e mostra a versão que saiu. Assim não depende de alguém lembrar.
- Antes de cada versão nova: subir a `version` no `app.json` e atualizar `src/domain/novidades.ts` (mesma versão e o que mudou), que alimenta a janela de novidades.

### 3.3 Arquivo AAB e chave de assinatura
A Play aceita só arquivos **AAB**. Hoje o app sai como APK, assinado com a chave de depuração, que a loja recusa.

Como funciona a assinatura na Play:
- **Chave de envio:** nós assinamos o AAB com ela antes de mandar.
- **Chave do app:** a Google guarda e usa para assinar o que vai para os celulares ("Assinatura de apps do Google Play").

**Decisão:** o build é feito **no computador do Bruno**, sem o EAS da Expo.

#### Chave de envio (Bruno, uma vez só)
- O Bruno gera a chave no próprio terminal com o `keytool`, que vem com o Java do Android Studio. O comando pergunta a senha na hora, e a senha **não passa pelo Claude** nem fica em nenhum arquivo do projeto. O comando exato fica no roteiro de build.
- A chave fica **fora do projeto**, numa pasta da conta do Windows (por exemplo `C:\Users\<usuário>\foque-chaves\foque-envio.jks`).
- As senhas ficam no arquivo **`gradle.properties` global** do usuário (`C:\Users\<usuário>\.gradle\gradle.properties`), que não faz parte do projeto nem vai para o GitHub.
- **Cópia de segurança obrigatória:**
  - o arquivo `.jks` num lugar fora do computador, como Google Drive ou pen drive;
  - a senha num gerenciador de senhas.
- Se a chave se perder, o app não está perdido. A Play Console permite pedir uma **nova chave de envio** ("Integridade do app → Redefinir chave de envio"), mas isso leva alguns dias.

#### Como o build usa a chave (Claude)
- A pasta `android/` é gerada e não pode ser editada à mão. Então a configuração da assinatura entra por um **plugin de configuração** do próprio projeto (`plugins/assinaturaLoja.js`), registrado no `app.json`.
- O plugin coloca no `android/app/build.gradle` uma configuração `release` que lê o caminho da chave e as senhas do `gradle.properties` global.
- Se as senhas não estiverem lá, o build de release continua usando a chave de depuração, como hoje. Assim o APK de teste continua funcionando em qualquer computador.

#### Roteiro de build da loja
Um comando só, `npm run build:loja`, que:
1. aumenta o `versionCode` no `app.json`;
2. regenera a pasta `android/` do zero (`npx expo prebuild --clean --platform android`), para não sair com configuração velha;
3. gera o AAB (`./gradlew bundleRelease`);
4. confere que o AAB foi assinado com a chave de envio e não com a de depuração. Se foi com a de depuração, avisa com erro;
5. mostra onde está o arquivo (`android/app/build/outputs/bundle/release/app-release.aab`) e o número da versão.

Depois, o Bruno sobe o AAB à mão na Play Console e faz um commit da mudança do `versionCode`.

As variáveis do `.env.local` (endereço e chave pública do Supabase, ID do cliente Web do Google) continuam funcionando como hoje, porque o build roda na mesma máquina.

### 3.4 Arquivos de configuração do Android
A pasta `android/` é gerada (não vai para o GitHub). Tudo é configurado pelo `app.json`:
- `android.allowBackup: false`. Hoje o backup do Android está ligado, e ele pode copiar o login salvo do app para outro aparelho (item 5.3).
- Tirar a permissão **`SYSTEM_ALERT_WINDOW`** (desenhar sobre outros apps). Ela entra por causa do menu de desenvolvimento, e o app não usa. A Play pede justificativa para essa permissão. Vai em `android.blockedPermissions`.
- Conferir que o **nível de API alvo** (`targetSdkVersion`) atende ao mínimo da Play no momento do envio. O Expo SDK 58 já vem com um nível recente.

---

## 4. Excluir a conta (Claude)

Pela política da Google, um app que deixa criar conta precisa:
1. deixar **excluir a conta dentro do app**;
2. ter um **link na web** onde a pessoa possa pedir a exclusão sem instalar o app. Esse link vai na ficha da Play.

### 4.1 No app
- No **Perfil**, um botão **"Excluir minha conta"** no final, em vermelho.
- Uma janela de confirmação: "Excluir sua conta? Seus focos, pontos, moedas, amigos e compras somem para sempre. Isso não pode ser desfeito."
- Para confirmar, a pessoa digita o próprio @. É uma ação grave, e isso evita um toque sem querer.
- Depois: o app sai da conta, limpa os dados locais e volta para a tela de entrada.

### 4.2 No servidor (migration `0015`)
- Função `excluir_minha_conta()` (`security definer`), que apaga o usuário do `auth.users`.
- As tabelas que apontam para o usuário com `on delete cascade` somem juntas: perfil, focos, sessões, amizades, compras, conquistas, foco ativo e pontos de amigos.
- A migration confere se todas as tabelas têm o `cascade`. Onde faltar, ela corrige.
- Nos amigos, a pessoa excluída simplesmente some da lista.

### 4.3 Na web
- Página "Excluir conta do Foque", publicada junto com a política de privacidade (item 6).
- Explica como excluir pelo app (Perfil → Excluir minha conta) e dá um **e-mail de contato** para quem não tem mais o app.
- **E-mail de contato do Foque:** profbrunoattina@gmail.com. É o mesmo da conta na Play Console e vale para tudo: loja, política de privacidade e pedidos de exclusão.

---

## 5. Correções de segurança (Claude)

Os pontos da análise de segurança que precisam estar resolvidos antes de abrir para o público:

### 5.1 Pontos falsos
**Problema:** o servidor aceita o horário de início e de fim que o app informa ao registrar um foco. Alguém mal-intencionado pode chamar a função direto e "concluir" focos que nunca fez, ganhando pontos e moedas.

**Correção (decidida):** o servidor confere a sessão de dois jeitos, conforme a internet.
- **Foco iniciado com internet:** `iniciar_foco` já grava o início no servidor (`focos_ativos`, com `sessao_id`). Para valer como concluída, `registrar_sessao` confere que já passou pelo menos a duração do foco desde esse início, com alguns segundos de folga. O início fica na tabela `inicios_de_foco`, porque o app apaga o `focos_ativos` assim que o foco termina. Se o tempo ainda não passou, o erro é temporário e o app envia de novo depois: ninguém perde ponto por causa de internet lenta.
- **Foco feito sem internet:** vale pontos também (decisão D3). O servidor não tem como saber o horário de verdade, então confere só o que dá:
  - o fim menos o início é pelo menos a duração;
  - o fim não está no futuro;
  - a sessão começou há no máximo 48 horas (essa regra já existe);
  - não se sobrepõe a outra sessão da mesma pessoa (essa regra já existe).
- **Limite diário** para os dois casos: no máximo **12 horas de foco** valendo pontos por dia. O que passar disso fica no histórico, sem pontos.

**O que continua possível:** alguém que chame a função direto ainda consegue inventar focos "sem internet" até o limite diário. O estrago fica limitado a pontos e moedas do próprio jogo, sem dinheiro envolvido.

### 5.2 Confirmação de e-mail (Bruno, no Supabase)
- Hoje dá para criar conta com qualquer e-mail, sem confirmar.
- Problema 1: alguém cria uma conta com o e-mail de outra pessoa. Quando a dona do e-mail entrar com o Google, as contas se unem pelo mesmo e-mail, e o invasor continua com a senha.
- Problema 2: dá para criar contas falsas à vontade para dar Pontos de Foco a si mesmo.
- **Correção:** ligar **Authentication → Sign In / Providers → Email → Confirm email**.
- O app precisa mostrar "Enviamos um link para o seu e-mail" depois do cadastro e tratar o erro "e-mail não confirmado" no login (Claude).
- O e-mail padrão do Supabase tem limite baixo de envios por hora. Se o app crescer, configurar um SMTP próprio, como o Resend gratuito.

### 5.3 Backup do Android
- Desligar o `allowBackup` (item 3.4) para o login salvo não ser copiado em backups.

### 5.4 Pedidos de amizade em massa
- Limitar quantos pedidos de amizade a mesma conta pode mandar por dia, **30 a cada 24 horas**, na função `pedir_amizade`. Pedidos cancelados também contam.

### 5.5 Quem é amigo de quem
- Conferir que a função `sao_amigos` e as regras de acesso (RLS) não deixam uma conta descobrir os amigos de outra.
- Restringir para responder só sobre a própria conta.

### 5.7 Conteúdo criado por usuários
Conferido em 2026-12-26 na [política da Google](https://support.google.com/googleplay/android-developer/answer/9876937): conteúdo de usuário é o que uma pessoa cria e **pelo menos parte das outras** vê. No Foque, isso vale para o **@** e o **nome do foco**, que aparece para os amigos e, nas conquistas por foco, para qualquer pessoa com conta. Para esses apps a Google pede:
- **Termos de uso** aceitos antes de criar conteúdo, dizendo o que é proibido;
- **denunciar** pessoas e conteúdo dentro do app;
- **bloquear** pessoas dentro do app;
- alguém que olhe as denúncias e aja.

**Feito em 2026-12-26** (migration `0016`, aplicada): termos com aceite, denunciar, bloquear e as ferramentas para cuidar das denúncias. Ver [moderacao.md](moderacao.md). O Bruno precisa olhar as denúncias com frequência.

### 5.6 Repositório público
O repositório no GitHub é público e vai continuar assim (decisão D4). Conferido em 2026-12-26:
- **Nenhum segredo no repositório:** o `.env.local` não vai para o GitHub, e não há senhas, chaves nem o e-mail pessoal do Bruno, nem no histórico. O `.env.example` só tem valores de exemplo.
- **Chave de assinatura:** fica fora do projeto (item 3.3), então não tem como ir para o GitHub por engano.
- **As regras do servidor ficam visíveis:** qualquer pessoa lê as migrations e sabe exatamente o que as funções aceitam. Isso não é um problema se as regras estiverem certas, mas torna as correções deste item 5 mais importantes.
- **Licença errada:** o arquivo `LICENSE` veio do modelo da Expo. Ele diz "MIT, Copyright 650 Industries (Expo)", ou seja, que o código é da Expo e que qualquer pessoa pode copiar e reusar tudo, **inclusive as artes do Foque e da Banquisa** que estão em `assets/`. Precisa ser trocado (decisão D8):
  - **(a) Todos os direitos reservados:** o código fica visível, mas ninguém pode copiar nem publicar um app igual sem autorização. É o mais simples para um app que vai para a loja.
  - **(b) Código MIT, artes reservadas:** o código pode ser reusado, mas a foca, a Banquisa e as outras artes continuam do Bruno.
  - **Decidido (D8): (b).** O `LICENSE` foi trocado em 2026-12-26: o código é MIT em nome do Bruno, e as artes da pasta `assets/`, o personagem e o nome Foque têm todos os direitos reservados.

---

## 6. Política de privacidade (Claude escreve, o Bruno publica)

A Play exige um link público. O texto, em português e simples, conta:
- **quais dados o app guarda:**
  - e-mail;
  - @ e aparência;
  - focos e sessões (nome, duração, horários);
  - pontos, moedas e compras da loja;
  - amizades e Pontos de Foco;
  - o nome e o e-mail vindos do Google, quando a pessoa entra com o Google;
- **para quê:** fazer o app funcionar, mostrar o progresso, mostrar aos amigos quem está focando e enviar mensagens do desenvolvedor por e-mail (quem pedir para não receber precisa ser retirado dos envios);
- **com quem compartilha:** os amigos aceitos veem o @, a aparência, o nível e o foco atual. Os dados ficam no **Supabase**, o servidor do app;
- o que o app **não faz:** não vende dados, não tem anúncios e não usa rastreamento;
- **como excluir a conta** (item 4) e o e-mail de contato;
- idade mínima: **13 anos** (decisão D5).

**Onde publicar (decidido):** **GitHub Pages** do próprio repositório, que é público. As páginas ficam na pasta `docs/` (`privacidade.html` e `excluir-conta.html`), e o Bruno liga o Pages em **Settings → Pages → Branch `main`, pasta `/docs`**. Os links ficam no formato `https://brunoattina.github.io/Foque/privacidade.html`.

---

## 7. Login com Google para todo mundo (Bruno)

No **Google Cloud Console**, projeto "Foque":
1. ✅ **Tela de consentimento OAuth → Publicar app** (publicada em 2026-12-27). Antes, em **Branding**, foi preciso preencher a página inicial, a política de privacidade, os termos e o domínio autorizado `brunoattina.github.io`. O logotipo ficou vazio de propósito: com ele, a Google exige a verificação do app.
2. ✅ **Novos IDs de cliente Android** (2026-12-27):
   - O app baixado da loja é assinado pela chave da Google, que tem outro SHA-1.
   - Pegar o SHA-1 em **Play Console → Testar e lançar → Configuração → Integridade do app → Assinatura do app** e criar um cliente Android com o pacote `com.attina.foque` e esse SHA-1. **São três chaves** (clássica, pós-quântica e a do Android 16 ou anterior), cada uma com o seu cliente. Lista em [login-google.md](login-google.md).
   - Cadastrar também o SHA-1 da **chave de envio** do Bruno (`keytool -list -v -keystore <arquivo .jks>` mostra), para o arquivo gerado no computador funcionar antes de passar pela loja.
   - Sem isso, o "Entrar com Google" falha no app da loja.

---

## 8. Supabase pronto para usuários de verdade (Bruno)

- **Confirmação de e-mail** ligada (item 5.2).
- **Projeto pausado:** no plano gratuito, o Supabase **pausa o projeto depois de 7 dias sem uso**, e o app para de funcionar até alguém reativar no painel. Durante o teste fechado, os testadores mantêm o projeto ativo.
  - **Decidido:** fica no plano gratuito por enquanto (D6). Se o projeto pausar, reativar no painel. Rever se o app crescer.
- **URL do site e links de redirecionamento** (Authentication → URL Configuration): conferir se apontam para o app (`foque://`) e não para `localhost`.
- **Modelos de e-mail** (confirmação e troca de senha) em português. O modelo **Reset password** precisa mostrar o código `{{ .Token }}`, que a pessoa digita no app ("Esqueci minha senha").
- **URL do site** (Authentication → URL Configuration → Site URL): `https://brunoattina.github.io/Foque/email-confirmado.html`, para onde vai quem confirma o e-mail.
- **SMTP próprio:** o e-mail padrão do Supabase é só para testes, com poucos envios por hora e apenas para e-mails da equipe do projeto. Sem um SMTP próprio, a confirmação de e-mail e a troca de senha não chegam aos usuários. Configurar **antes** de ligar a confirmação de e-mail.
  - **Teste fechado (sugestão):** um Gmail criado só para o app, com verificação em duas etapas e uma **senha de app** (`smtp.gmail.com`, porta `465`). Não usar a conta da Play Console: um bloqueio por envio automático tiraria o acesso ao painel.
  - **Lançamento (sugestão):** domínio próprio com um serviço como o Resend. Só mudam os campos no Supabase; o app fica igual.
  - A senha vai direto no painel do Supabase, nunca no repositório.

---

## 9. Página da loja (Claude prepara, o Bruno revisa e envia)

| Item | Regra da Play | Quem faz |
| --- | --- | --- |
| Nome | até 30 caracteres: "Foque" | pronto |
| Descrição curta | até 80 caracteres | Claude |
| Descrição completa | até 4000 caracteres | Claude |
| Ícone | 512 × 512 PNG | Claude gera a partir do ícone do app |
| Imagem de destaque | 1024 × 500 | Claude monta com a arte do Foque e da Banquisa |
| Capturas de tela | de 2 a 8, de celular | Claude tira no emulador: Focar, sessão com a Banquisa, resultado, Loja, Perfil |
| Categoria | Produtividade | Bruno |
| E-mail de contato | obrigatório | profbrunoattina@gmail.com (item 4.3) |

Sugestão de descrição curta: **"Cronômetro de foco com uma foca, amigos na Banquisa e pontos que viram moedas."** (78 caracteres)

---

## 10. Formulários da Play Console (Bruno)

Roteiro de respostas. Os formulários ficam em **Monitorar e melhorar → Política e programas → Conteúdo do app** (ou nos links de **Painel → Configurar o app**):

| Formulário | Resposta |
| --- | --- |
| Acesso ao app | "Todas ou algumas funcionalidades são restritas": informar uma **conta de teste para os revisores** (e-mail e senha, sem Google). Criar uma conta só para isso, por exemplo @revisor. |
| Anúncios | Não tem anúncios. |
| Classificação do conteúdo | Questionário: categoria "Utilitário/produtividade". Tem interação entre usuários? **Sim**: os amigos veem o @ e o nome do foco, que a pessoa escreve, e mandam Pontos de Foco. Não tem chat nem envio de fotos. Tem denúncia, bloqueio e termos de uso. |
| Público-alvo | 13 anos ou mais (ver item 6). Não é voltado para crianças. |
| Segurança dos dados | Ver a tabela "Tipos de dados" abaixo. Não compartilha com terceiros. Dados criptografados em trânsito: **sim**. Usuário pode pedir exclusão: **sim** (link do item 4.3). |
| App de órgão do governo, financeiro, de saúde | Não. |
| Política de privacidade | Link do item 6. |

**Tipos de dados** (formulário "Segurança dos dados"). Em todos: coletado, **não** compartilhado.

| Grupo | Tipo | Obrigatório? | Finalidade |
| --- | --- | --- | --- |
| Informações pessoais | Nome | Opcional (só quem entra com o Google) | Gerenciamento da conta |
| Informações pessoais | Endereço de e-mail | Obrigatório | Funcionalidade do app, gerenciamento da conta e comunicações do desenvolvedor |
| Informações pessoais | IDs de usuário (o @) | Obrigatório | Funcionalidade do app e gerenciamento da conta |
| Fotos e vídeos | Fotos (a do perfil do Google) | Opcional | Gerenciamento da conta |
| Atividade no app | Interações no app e outro conteúdo gerado pelo usuário (focos e pontos) | Obrigatório | Funcionalidade do app |
| IDs do dispositivo ou outros (**a partir da 1.1.0**) | IDs do dispositivo ou outros (endereço do aparelho para notificações) | Opcional | Funcionalidade do app |

---

## 11. Teste fechado (Bruno e os testadores)

1. Em **Testar e lançar → Teste fechado**, criar uma faixa e enviar o AAB.
2. Cadastrar os testadores numa lista de e-mails (contas Google). São **pelo menos 12**, e eles precisam **aceitar o convite** pelo link e instalar pela Play.
3. Os 12 precisam ficar no teste por **14 dias seguidos**. Vale pedir para usarem de verdade: focar, adicionar amigos, comprar na loja.
4. Correções durante o teste: novo AAB na mesma faixa. Os dias não zeram.
5. Fazer os testes que faltam em [testes-pendentes.md](testes-pendentes.md) durante esse período.

---

## 12. Acesso de produção e lançamento (Bruno)

1. Depois dos 14 dias, o botão **"Solicitar acesso à produção"** é liberado no Painel.
2. A Google faz perguntas sobre o teste: quantos testadores, o que mudou com o retorno deles. A resposta leva até uns 7 dias.
3. Aprovado: criar a versão de **Produção** com o AAB, escolher os países (Brasil) e enviar para revisão. A revisão costuma levar de horas a alguns dias.

---

## 13. Ordem de trabalho proposta

1. **Agora, em paralelo:**
   - **Bruno:** criar o app na Play Console (item 2) e começar a juntar os 12 testadores.
   - **Claude:** itens 3, 4 e 5 (código e migration `0015`) e textos do item 6.
2. **Bruno:** aplicar a migration `0015`, ligar a confirmação de e-mail, publicar as páginas web e publicar a tela de consentimento do Google.
3. **Bruno:** gerar a chave de envio (item 3.3). **Claude:** primeiro build AAB no computador e capturas de tela para a loja.
4. **Bruno:** enviar o AAB para o teste fechado, preencher os formulários, cadastrar o SHA-1 da Google e convidar os testadores.
5. 14 dias de teste, com as correções que aparecerem.
6. Acesso de produção e lançamento.

---

## 14. Decisões em aberto

| # | Decisão | Sugestão |
| --- | --- | --- |
| D1 | Build pelo **EAS** ou local | ✅ decidido: **local**, no computador do Bruno |
| D2 | E-mail de contato do app (loja, política de privacidade, exclusão de conta) | ✅ decidido: profbrunoattina@gmail.com |
| D3 | Foco feito **sem internet**: vale pontos? (item 5.1) | ✅ decidido: **vale pontos**, com as conferências e o limite diário do item 5.1 |
| D4 | Onde publicar a política de privacidade e a página de exclusão | ✅ decidido: GitHub Pages do repositório, que é público e continua público (item 5.6) |
| D5 | Idade mínima | ✅ decidido: **13 anos**. Abaixo de 13, o app entraria nas regras da Play para apps infantis e precisaria do consentimento dos pais (LGPD). Abrir para crianças fica para o futuro. |
| D6 | Supabase depois de publicado: gratuito ou Pro | ✅ decidido: gratuito por enquanto |
| D7 | Confirmar a exclusão de conta digitando o @ | ✅ decidido: sim |
| D8 | Licença do repositório (item 5.6) | ✅ decidido: código MIT, artes com todos os direitos reservados |

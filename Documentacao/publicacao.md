# Publicação na Google Play

> **Status:** plano (2026-12-26), aguardando revisão. A conta de desenvolvedor na Play Console já foi criada e paga.

Este documento lista tudo o que falta para o Foque sair na Google Play, em que ordem fazer e quem faz cada parte.

---

## 1. Visão geral

| # | Etapa | Quem faz | Situação |
| --- | --- | --- | --- |
| 1 | Conta de desenvolvedor na Play Console | Bruno | ✅ feito |
| 2 | Criar o app na Play Console | Bruno | a fazer |
| 3 | Ajustes no app para a loja: nome, versão, AAB, chave de assinatura | Claude | a fazer |
| 4 | Excluir a conta pelo app e pela web | Claude (o Bruno aplica a migration) | a fazer |
| 5 | Correções de segurança | Claude (o Bruno aplica a migration) | a fazer |
| 6 | Política de privacidade publicada num link | Claude escreve e o Bruno publica | a fazer |
| 7 | Login com Google funcionando para qualquer pessoa | Bruno (Google Cloud) | a fazer |
| 8 | Supabase pronto para usuários de verdade | Bruno (painel do Supabase) | a fazer |
| 9 | Página da loja: textos, ícone e imagens | Claude prepara e o Bruno revisa e envia | a fazer |
| 10 | Formulários da Play Console | Bruno, com o roteiro deste documento | a fazer |
| 11 | Teste fechado: 12 testadores por 14 dias | Bruno e os testadores | a fazer |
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

O **nome do pacote** (`com.brunoattina.foque`) fica preso ao app no primeiro envio e nunca mais muda.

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

**Correção proposta:** o servidor passa a usar o horário que **ele mesmo** registrou.
- `iniciar_foco` já grava o início no servidor (`focos_ativos`, com `sessao_id`).
- `registrar_sessao` só aceita uma sessão **concluída** se:
  - houver um foco iniciado no servidor com aquele `sessao_id`;
  - já tiver passado pelo menos a duração do foco desde esse início (com alguns segundos de folga).
- **Limite diário de pontos** como segunda proteção: no máximo 24 horas de foco somadas por dia.

**Efeito colateral:** hoje um foco feito **sem internet** é enviado depois e vale pontos. Com a correção, ele não teria o início registrado no servidor.

**[pendente]** Escolher uma das opções:
- (a) foco sem internet do começo ao fim **não vale pontos** (fica no histórico, com um aviso);
- (b) aceitar sem conferência, mas só até um limite por dia.

Sugestão: **(a)**. É simples, e o foco já depende da internet para a Banquisa e os Pontos de Foco.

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
- Limitar quantos pedidos de amizade a mesma conta pode mandar por dia, por exemplo 30, na função `pedir_amizade`.

### 5.5 Quem é amigo de quem
- Conferir que a função `sao_amigos` e as regras de acesso (RLS) não deixam uma conta descobrir os amigos de outra.
- Restringir para responder só sobre a própria conta.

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
- **para quê:** fazer o app funcionar, mostrar o progresso e mostrar aos amigos quem está focando;
- **com quem compartilha:** os amigos aceitos veem o @, a aparência, o nível e o foco atual. Os dados ficam no **Supabase**, o servidor do app;
- o que o app **não faz:** não vende dados, não tem anúncios e não usa rastreamento;
- **como excluir a conta** (item 4) e o e-mail de contato;
- idade mínima: **[pendente]** sugestão de 13 anos.

**Onde publicar:** **[pendente]**
- **GitHub Pages** do repositório, numa pasta `site/` com `privacidade.html` e `excluir-conta.html`. É grátis, mas exige um repositório público. Num repositório privado, o GitHub Pages só funciona em plano pago.
- Se o repositório for privado, uma alternativa grátis é um repositório público separado, só com essas duas páginas.

---

## 7. Login com Google para todo mundo (Bruno)

No **Google Cloud Console**, projeto "Foque":
1. **Tela de consentimento OAuth → Publicar app.** Hoje ela está "em teste", e só os e-mails cadastrados como testadores conseguem entrar com o Google. Como o app pede só nome, e-mail e foto, a publicação não deve precisar de revisão da Google.
2. **Novo ID de cliente Android:**
   - O app baixado da loja é assinado pela chave da Google, que tem outro SHA-1.
   - Pegar o SHA-1 em **Play Console → Testar e lançar → Configuração → Integridade do app → Assinatura do app** e criar um cliente Android com o pacote `com.brunoattina.foque` e esse SHA-1.
   - Cadastrar também o SHA-1 da **chave de envio** do Bruno (`keytool -list -v -keystore <arquivo .jks>` mostra), para o arquivo gerado no computador funcionar antes de passar pela loja.
   - Sem isso, o "Entrar com Google" falha no app da loja.

---

## 8. Supabase pronto para usuários de verdade (Bruno)

- **Confirmação de e-mail** ligada (item 5.2).
- **Projeto pausado:** no plano gratuito, o Supabase **pausa o projeto depois de 7 dias sem uso**, e o app para de funcionar até alguém reativar no painel. Durante o teste fechado, os testadores mantêm o projeto ativo.
  - **[pendente]** Depois de publicado, ficar no gratuito e acompanhar, ou assinar o Pro (US$ 25 por mês)?
- **URL do site e links de redirecionamento** (Authentication → URL Configuration): conferir se apontam para o app (`foque://`) e não para `localhost`.
- **Modelos de e-mail** (confirmação e troca de senha) em português.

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

Roteiro de respostas, em **Painel → Configurar o app**:

| Formulário | Resposta |
| --- | --- |
| Acesso ao app | "Todas ou algumas funcionalidades são restritas": informar uma **conta de teste para os revisores** (e-mail e senha, sem Google). Criar uma conta só para isso, por exemplo @revisor. |
| Anúncios | Não tem anúncios. |
| Classificação do conteúdo | Questionário: categoria "Utilitário/produtividade". Tem interação entre usuários? **Sim** (amigos veem o @ e mandam Pontos de Foco), mas sem chat nem texto livre. |
| Público-alvo | 13 anos ou mais (ver item 6). Não é voltado para crianças. |
| Segurança dos dados | Coleta: **e-mail**, **nome de usuário**, **atividade no app** (focos e pontos). Finalidade: funcionalidade do app e gerenciamento da conta. Não compartilha com terceiros. Dados criptografados em trânsito: **sim**. Usuário pode pedir exclusão: **sim** (link do item 4.3). |
| App de órgão do governo, financeiro, de saúde | Não. |
| Política de privacidade | Link do item 6. |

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
| D3 | Foco feito **sem internet**: vale pontos? (item 5.1) | não vale pontos, fica só no histórico |
| D4 | Onde publicar a política de privacidade e a página de exclusão | GitHub Pages (repositório público, ou um repositório público separado) |
| D5 | Idade mínima | 13 anos |
| D6 | Supabase depois de publicado: gratuito ou Pro | gratuito no começo, acompanhando o uso |
| D7 | Confirmar a exclusão de conta digitando o @ | sim |

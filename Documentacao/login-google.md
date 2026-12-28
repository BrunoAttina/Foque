# Entrar com Google

A pessoa pode criar a conta ou entrar no Foque com a conta Google, além de e-mail e senha.

**Status:** implementado no Android. iPhone fica para quando houver versão para iOS (junto com "Entrar com Apple").

## Como funciona
1. Nas telas **Entrar** e **Criar conta**, o botão **"Entrar com Google"** fica abaixo do botão principal, separado por "ou".
2. O Android mostra as contas Google do aparelho (sem abrir o navegador). A pessoa escolhe uma.
3. O Google devolve um `idToken`; o app entrega ao Supabase (`signInWithIdToken`), que abre a conta ou cria uma nova.
4. **Conta nova:** o perfil nasce sem @, e o app leva para a tela **Escolher o @** (o mesmo fluxo de quem não tem @).
5. **Cancelar** a escolha de conta não mostra erro.
6. **Sair** do Foque também sai do Google no aparelho, para a escolha de conta aparecer de novo na próxima vez.

## Mesmo e-mail: contas unidas
- Se já existe uma conta com e-mail e senha e a pessoa entra com o Google **usando o mesmo e-mail**, o Supabase liga a identidade Google a essa conta (ligação automática de identidades). Fica **uma conta só**: mesmos pontos, focos, conquistas, moedas e amigos.
- O app **avisa** quando isso acontece: "Contas unidas — sua conta Google foi ligada à conta que você já tinha no Foque..." Depois disso, dá para entrar das duas formas.
- Como o app sabe: depois do login, a conta tem as identidades `email` e `google`, e a do Google foi criada há menos de 2 minutos.
- O Supabase só une as contas quando o e-mail da conta antiga está confirmado. (Decisão do dono, 2026-11-30: unir e avisar.)

## Configuração (fora do código)
| Onde | O quê |
| --- | --- |
| Google Cloud Console | Projeto "Foque", tela de consentimento OAuth (tipo Externo; publicada em 2026-12-27, qualquer conta Google entra). IDs de cliente OAuth: um **Aplicativo da Web** (usado pelo Supabase e pelo app) e um **Android** para cada chave que assina o app (pacote `com.attina.foque` + SHA-1; ver a tabela abaixo). |
| Supabase → Authentication → Providers → Google | Ativado, com o Client ID e o Client Secret do cliente **Web**. Em "Client IDs autorizados": o do Web primeiro, depois o do Android. |
| `.env.local` (fora do Git) | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = Client ID do cliente **Web**. Não é secreto. O Client Secret fica só no painel do Supabase. |

**SHA-1 das chaves:** cada chave precisa do seu próprio cliente Android no Google Cloud. A Play assina o app com **três chaves** (assinatura pronta para criptografia pós-quântica), conforme a versão do Android do aparelho. As três ficam em **Play Console → Assinatura de apps**.

| Chave | Quando é usada | SHA-1 |
| --- | --- | --- |
| Depuração | app de desenvolvimento e APKs de teste antigos | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
| Envio (do Bruno) | builds de release feitos no computador | `90:F2:4A:6A:B7:0E:BD:72:79:45:C5:D7:BB:E5:31:1C:A5:CD:11:86` |
| Play, clássica | app da loja no Android 17 ou mais novo | `5F:4A:BA:81:7F:F6:87:EB:B0:7B:5B:37:6B:D3:32:02:76:2B:86:46` |
| Play, pós-quântica | app da loja no Android 17 ou mais novo | `09:CC:A6:A9:C9:63:72:8B:98:47:4A:52:57:E9:8A:2C:2D:F8:3C:01` |
| Play, Android 16 ou anterior | app da loja no Android 16 ou anterior | `78:31:E3:28:1E:CB:1C:73:78:95:8F:8F:EC:E3:AB:0B:89:30:E1:0C` |

Se faltar alguma, o login falha só nos aparelhos que usam aquela chave, com a mensagem "Não foi possível entrar com o Google. Verifique sua conexão e tente de novo". Foi o que aconteceu em 2026-12-27, com só a clássica cadastrada; resolvido ao cadastrar as outras duas.

A partir da próxima versão (depois da versionCode 3), esse caso mostra "O login com Google não está funcionando nesta versão do app", e os outros erros do Google mostram o código, para ajudar a descobrir a causa por um print.

## No app
- Biblioteca `@react-native-google-signin/google-signin` (módulo "Original", gratuito). Tem código nativo: exige gerar o app de novo (`npx expo run:android` ou um APK novo).
- **Sem config plugin no `app.json`:** o plugin da biblioteca só serve para o iPhone (`iosUrlScheme`) ou para quem usa Firebase. Sem opções, ele ativa a variante do Firebase e quebra a build do Android. No Android, a parte nativa entra pela ligação automática de bibliotecas. Ao fazer a versão iOS, adicionar o plugin com `iosUrlScheme`.
- `src/services/loginGoogle.ts`: `entrarComGoogle()` (devolve `null` se a pessoa cancelou, e `contaUnida`) e `sairDoGoogle()`.
- `src/components/BotaoGoogle.tsx`: o botão, o separador "ou" e o aviso de contas unidas.

## Em aberto
- **Entrar com Apple** e Google no iPhone, quando houver versão iOS.

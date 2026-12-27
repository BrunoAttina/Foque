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
| Google Cloud Console | Projeto "Foque", tela de consentimento OAuth (tipo Externo; publicada em 2026-12-27, qualquer conta Google entra). Dois IDs de cliente OAuth: **Aplicativo da Web** (usado pelo Supabase e pelo app) e **Android** (pacote `com.attina.foque` + SHA-1 da chave que assina o app). |
| Supabase → Authentication → Providers → Google | Ativado, com o Client ID e o Client Secret do cliente **Web**. Em "Client IDs autorizados": o do Web primeiro, depois o do Android. |
| `.env.local` (fora do Git) | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = Client ID do cliente **Web**. Não é secreto. O Client Secret fica só no painel do Supabase. |

**SHA-1 da chave:** hoje o app (emulador e APK de release) é assinado com a chave de depuração padrão, SHA-1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`. Ao publicar na Play Store, cadastrar também o SHA-1 da chave da loja em um novo cliente Android.

## No app
- Biblioteca `@react-native-google-signin/google-signin` (módulo "Original", gratuito). Tem código nativo: exige gerar o app de novo (`npx expo run:android` ou um APK novo).
- **Sem config plugin no `app.json`:** o plugin da biblioteca só serve para o iPhone (`iosUrlScheme`) ou para quem usa Firebase. Sem opções, ele ativa a variante do Firebase e quebra a build do Android. No Android, a parte nativa entra pela ligação automática de bibliotecas. Ao fazer a versão iOS, adicionar o plugin com `iosUrlScheme`.
- `src/services/loginGoogle.ts`: `entrarComGoogle()` (devolve `null` se a pessoa cancelou, e `contaUnida`) e `sairDoGoogle()`.
- `src/components/BotaoGoogle.tsx`: o botão, o separador "ou" e o aviso de contas unidas.

## Em aberto
- **Entrar com Apple** e Google no iPhone, quando houver versão iOS.
- Cadastrar no Google Cloud o SHA-1 da chave de assinatura da Play (novo cliente Android) e testar o login no app instalado pela loja.

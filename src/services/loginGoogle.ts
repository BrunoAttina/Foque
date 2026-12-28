// Entrar com Google: o Android mostra as contas Google do aparelho, o Google devolve um idToken
// e o Supabase abre (ou cria) a conta com ele. Ver Documentacao/login-google.md.
import { ErroAuth } from './auth';
import { mensagemDeFalha } from './falhas';
import { supabase } from './supabase';

/** Client ID do cliente "Aplicativo da Web" do Google Cloud (em .env.local, não é secreto). */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

type ModuloGoogle = typeof import('@react-native-google-signin/google-signin');

let modulo: ModuloGoogle | null = null;

/**
 * Carrega a biblioteca só quando a pessoa usa o login com Google.
 * Num app compilado sem ela (APK antigo), importar no topo derrubaria o app inteiro;
 * assim, só o login com Google fica indisponível.
 */
async function carregar(): Promise<ModuloGoogle> {
  if (modulo) return modulo;
  if (!WEB_CLIENT_ID) throw new ErroAuth('Login com Google não está configurado neste app.');
  try {
    const carregado = await import('@react-native-google-signin/google-signin');
    carregado.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    modulo = carregado;
    return carregado;
  } catch {
    throw new ErroAuth('Login com Google não está disponível nesta versão do app. Atualize o app.');
  }
}

/** Códigos do Google Play Services que a biblioteca não lista em statusCodes. */
const GOOGLE_SEM_CONEXAO = '7';
/** Pacote ou SHA-1 da chave sem cliente Android no Google Cloud. Ver Documentacao/login-google.md. */
const GOOGLE_APP_NAO_CADASTRADO = '10';

/** Até quanto tempo depois de criada a identidade Google ainda é "recém-ligada". */
const JANELA_DE_LIGACAO_MS = 2 * 60 * 1000;

export interface ResultadoLoginGoogle {
  /**
   * true se a conta Google acabou de ser ligada a uma conta que já existia com o mesmo e-mail
   * (criada com e-mail e senha). O app avisa a pessoa.
   */
  contaUnida: boolean;
  email: string | null;
}

/**
 * Abre a escolha de conta Google e entra no Foque.
 * Devolve null se a pessoa cancelou. Lança ErroAuth nos outros problemas.
 */
export async function entrarComGoogle(): Promise<ResultadoLoginGoogle | null> {
  const { GoogleSignin, isErrorWithCode, statusCodes } = await carregar();

  let idToken: string | null;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const resposta = await GoogleSignin.signIn();
    if (resposta.type !== 'success') return null;
    idToken = resposta.data.idToken;
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) return null;
      if (e.code === statusCodes.IN_PROGRESS) throw new ErroAuth('O login com Google já está aberto.');
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new ErroAuth('Este celular não tem o Google Play Services atualizado.');
      }
      if (e.code === GOOGLE_SEM_CONEXAO) {
        throw new ErroAuth('Não foi possível entrar com o Google. Verifique sua conexão e tente de novo.');
      }
      if (e.code === GOOGLE_APP_NAO_CADASTRADO) {
        throw new ErroAuth(
          'O login com Google não está funcionando nesta versão do app. O problema é do nosso lado. Por enquanto, entre com e-mail e senha.',
        );
      }
      // O código ajuda a descobrir a causa quando alguém manda um print.
      throw new ErroAuth(
        `O Google não concluiu o login (código ${e.code}). Tente de novo ou entre com e-mail e senha.`,
      );
    }
    throw new ErroAuth('O Google não concluiu o login. Tente de novo ou entre com e-mail e senha.');
  }
  if (!idToken) throw new ErroAuth('O Google não devolveu a identificação da conta. Tente de novo.');

  const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
  if (error) {
    // Sai do Google também, para a pessoa poder escolher outra conta na próxima tentativa.
    await GoogleSignin.signOut().catch(() => undefined);
    throw new ErroAuth(mensagemDeFalha('Não foi possível entrar com o Google.', error));
  }

  // Conta unida: o usuário já tinha a identidade de e-mail e a do Google acabou de ser criada.
  const identidades = data.user?.identities ?? [];
  const google = identidades.find((i) => i.provider === 'google');
  const temEmailESenha = identidades.some((i) => i.provider === 'email');
  const googleRecente =
    !!google?.created_at && Date.now() - new Date(google.created_at).getTime() < JANELA_DE_LIGACAO_MS;

  return { contaUnida: temEmailESenha && googleRecente, email: data.user?.email ?? null };
}

/** Sai também do Google no aparelho (na próxima vez, a escolha de conta aparece de novo). Nunca lança. */
export async function sairDoGoogle(): Promise<void> {
  try {
    // Carrega mesmo que o login tenha sido em outra abertura do app (a conta Google fica guardada no aparelho).
    const { GoogleSignin } = await carregar();
    await GoogleSignin.signOut();
  } catch {
    // Não entrou com Google, ou o módulo não está disponível: nada a fazer.
  }
}

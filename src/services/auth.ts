import { VERSAO_TERMOS } from '../domain/termos';
import { mensagemDeFalha } from './falhas';
import { descartarPendentes } from './filaSessoes';
import { encerrarFocoAtivo } from './focoAtivo';
import { sairDoGoogle } from './loginGoogle';
import { desligarNotificacoes } from './notificacoes';
import { supabase } from './supabase';

export interface Perfil {
  id: string;
  username: string | null;
  /** Aparência do Foque em uso, como está no servidor. */
  aparencia: string;
  /** Quando viu (ou pulou) a apresentação do tutorial. null = mostrar. Ver Documentacao/tutorial.md. */
  tutorialVistoEm: string | null;
  /** Quando fechou o cartão de Primeiros passos. null = mostrar. */
  passosDispensadosEm: string | null;
  /** Versão dos Termos de Uso aceita. null = nenhuma; ausente = não dá para saber (cópia ou banco antigos). */
  termosVersao?: number | null;
}

/** Converte erros do Supabase em mensagens para a pessoa. */
function mensagemDeErro(erro: { code?: string; message: string }): string {
  switch (erro.code) {
    case 'invalid_credentials':
      return 'E-mail ou senha incorretos.';
    case 'email_not_confirmed':
      return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Já existe uma conta com esse e-mail.';
    case 'weak_password':
      return 'Essa senha é fraca. Tente uma mais longa.';
    case 'same_password':
      return 'Essa já é a sua senha atual. Escolha outra, ou volte e entre com ela.';
    case 'otp_expired':
      return 'Código errado ou vencido. Confira os números ou peça outro.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
    case '23505':
      return 'Esse @ já está em uso.';
    case 'email_address_invalid':
      return 'Esse e-mail não é válido. Confira se digitou certo.';
    default:
      // O servidor de e-mail recusou o envio (cadastro ou "Esqueci minha senha").
      if (/error sending .*email/i.test(erro.message)) {
        return 'Não conseguimos enviar o e-mail agora. O problema foi do nosso lado. Tente de novo em alguns minutos.';
      }
      return mensagemDeFalha('Algo deu errado.', erro);
  }
}

export class ErroAuth extends Error {}

export async function usernameDisponivel(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('username_disponivel', { nome: username });
  if (error) throw new ErroAuth(mensagemDeErro(error));
  return data === true;
}

/** Cria a conta, já com o aceite dos termos marcado na tela. Retorna true se já entrou, ou false se precisa confirmar o e-mail. */
export async function cadastrar(email: string, senha: string, username: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: senha,
    options: { data: { username, termos_versao: VERSAO_TERMOS } },
  });
  if (error) throw new ErroAuth(mensagemDeErro(error));
  // Com a confirmação de e-mail ligada, um e-mail já cadastrado não dá erro:
  // o Supabase devolve um usuário sem identidades e não envia nada.
  if (!data.session && data.user?.identities?.length === 0) {
    throw new ErroAuth('Já existe uma conta com esse e-mail.');
  }
  return data.session !== null;
}

export async function entrar(email: string, senha: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw new ErroAuth(mensagemDeErro(error));
}

/**
 * Esqueci minha senha, passo 1: envia um código para o e-mail.
 * O servidor não conta se o e-mail tem conta ou não.
 */
export async function enviarCodigoDeRecuperacao(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new ErroAuth(mensagemDeErro(error));
}

/**
 * Passo 2: confere o código. Se estiver certo, o Supabase já abre a sessão.
 * Quem chama liga useAuth.recuperandoSenha antes, para o app não abrir sem a senha nova.
 */
export async function confirmarCodigoDeRecuperacao(email: string, codigo: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: codigo, type: 'recovery' });
  if (error) throw new ErroAuth(mensagemDeErro(error));
}

/** Passo 3: salva a senha nova e desconecta os outros aparelhos. */
export async function definirNovaSenha(senha: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) throw new ErroAuth(mensagemDeErro(error));
  await supabase.auth.signOut({ scope: 'others' });
}

/** Desistiu depois do código e antes da senha nova: fecha a sessão aberta pelo código. */
export async function abandonarRecuperacao(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

export async function sair(): Promise<void> {
  // Antes do signOut: depois dele não há mais token para apagar o status "focando agora".
  await encerrarFocoAtivo();
  await desligarNotificacoes();
  await supabase.auth.signOut();
  // Quem entrou com Google: na próxima vez, a escolha de conta aparece de novo.
  await sairDoGoogle();
}

/**
 * Apaga a conta e todos os dados dela no servidor (migration 0015) e sai do app.
 * O servidor confere o @ de novo. Lança ErroAuth se não conseguir; nesse caso nada foi apagado.
 */
export async function excluirConta(userId: string, username: string): Promise<void> {
  const { error } = await supabase.rpc('excluir_minha_conta', { p_username: username });
  if (error?.code === '22023') throw new ErroAuth('O @ digitado não confere com o da sua conta.');
  if (error) throw new ErroAuth(mensagemDeFalha('Não foi possível excluir a conta.', error));
  await descartarPendentes(userId);
  await desligarNotificacoes();
  await sairDoGoogle();
  // Só neste aparelho: no servidor a conta já não existe.
  await supabase.auth.signOut({ scope: 'local' });
}

const COLUNAS_PERFIL = 'id, username, aparencia, tutorial_visto_em, passos_dispensados_em';

interface LinhaPerfil {
  id: string;
  username: string | null;
  aparencia: string;
  tutorial_visto_em: string | null;
  passos_dispensados_em: string | null;
  termos_versao?: number | null;
}

export async function buscarPerfil(userId: string): Promise<Perfil | null> {
  const buscar = (colunas: string) =>
    supabase.from('profiles').select(colunas).eq('id', userId).maybeSingle<LinhaPerfil>();

  let { data, error } = await buscar(`${COLUNAS_PERFIL}, termos_versao`);
  // Banco ainda sem a migration 0016 (coluna inexistente): carrega como antes, sem pedir o aceite.
  if (error?.code === '42703' || error?.code === 'PGRST204') ({ data, error } = await buscar(COLUNAS_PERFIL));
  if (error) throw new ErroAuth(mensagemDeErro(error));
  if (!data) return null;
  return {
    id: data.id,
    username: data.username,
    aparencia: data.aparencia,
    tutorialVistoEm: data.tutorial_visto_em,
    passosDispensadosEm: data.passos_dispensados_em,
    termosVersao: data.termos_versao,
  };
}

/** Registra no servidor que a pessoa aceitou os termos atuais (migration 0016). */
export async function aceitarTermos(): Promise<void> {
  const { error } = await supabase.rpc('aceitar_termos', { p_versao: VERSAO_TERMOS });
  if (error) throw new ErroAuth(mensagemDeErro(error));
}

export async function definirUsername(userId: string, username: string): Promise<void> {
  const { error } = await supabase.from('profiles').update({ username }).eq('id', userId);
  if (error) throw new ErroAuth(mensagemDeErro(error));
}

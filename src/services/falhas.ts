// Mensagens de falha: só manda conferir a conexão quando a falha foi mesmo de conexão.
// Os textos de cada situação conhecida (código do erro) ficam em cada serviço.

interface Falha {
  name?: string;
  message?: string;
  code?: string;
  status?: number;
}

/**
 * true se o pedido nem chegou ao servidor (sem internet, rede instável, pedido interrompido).
 * - Login (auth-js): AuthRetryableFetchError com status 0. Com status 5xx, quem falhou foi o servidor.
 * - Banco (postgrest-js): code vazio (''). As respostas do servidor trazem um código, ou nenhum campo code.
 * - fetch direto: a exceção do Expo ou do React Native.
 */
export function semConexao(erro: unknown): boolean {
  if (typeof erro !== 'object' || erro === null) return false;
  const { name, message, code, status } = erro as Falha;
  if (name === 'AuthRetryableFetchError') return status === 0;
  if (code === '') return true;
  return /fetch failed|failed to fetch|network request failed/i.test(message ?? '');
}

/** Junta o que não deu certo com o que a pessoa pode fazer. Ex.: mensagemDeFalha('Não foi possível salvar.', error). */
export function mensagemDeFalha(oQueFalhou: string, erro: unknown): string {
  return semConexao(erro)
    ? `${oQueFalhou} Verifique sua conexão e tente de novo.`
    : `${oQueFalhou} O problema foi do nosso lado, não da sua internet. Tente de novo em alguns minutos.`;
}

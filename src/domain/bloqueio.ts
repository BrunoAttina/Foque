// Regras para diferenciar "bloqueou a tela" (pode, o foco continua) de
// "saiu do app" (o gelo quebra). Funções puras. Ver Documentacao/decisoes.md.
import type { EstadoTela } from '../../modules/foco-tela';

/** A tela pode ter apagado até 2 s antes de o app ir para segundo plano. */
export const JANELA_BLOQUEIO_MS = 2_000;

/** Depois de desbloquear, o Foque volta sozinho para a frente. Mais que isso = usou o celular. */
export const TOLERANCIA_DESBLOQUEIO_MS = 4_000;

/**
 * Ao ir para segundo plano: quando começou o bloqueio de tela? null = saiu do app.
 *
 * Enquanto a tela desbloqueia (principalmente tocando na notificação do foco), o Android
 * abre o app, pausa por um instante e abre de novo. Essa pausa ainda faz parte do último
 * bloqueio: quem decide é decidirRetorno, contando o tempo desde o desbloqueio.
 */
export function inicioDoBloqueio(tela: EstadoTela, agora: number, ultimoBloqueio: number | null): number | null {
  if (!tela.suportado) return null;
  if (!tela.telaAcesa) return agora;
  if (tela.telaDesligadaEm > 0 && agora - tela.telaDesligadaEm <= JANELA_BLOQUEIO_MS) return agora;
  if (ultimoBloqueio === null) return null;
  const acabouDeDesbloquear =
    tela.desbloqueadoEm > ultimoBloqueio && agora - tela.desbloqueadoEm <= TOLERANCIA_DESBLOQUEIO_MS;
  return tela.bloqueada || acabouDeDesbloquear ? ultimoBloqueio : null;
}

export type DecisaoRetorno = 'continuar' | 'concluir' | 'cancelar';

/**
 * Ao voltar para o Foque depois de um bloqueio de tela:
 * - concluir: o tempo acabou enquanto a tela estava bloqueada;
 * - cancelar: a pessoa desbloqueou e foi usar outra coisa antes de voltar;
 * - continuar: voltou direto para o Foque.
 */
export function decidirRetorno(params: {
  bloqueadoEm: number;
  endAt: number;
  desbloqueadoEm: number;
  agora: number;
}): DecisaoRetorno {
  const { bloqueadoEm, endAt, desbloqueadoEm, agora } = params;
  const desbloqueou = desbloqueadoEm > bloqueadoEm;
  const limite = desbloqueou ? desbloqueadoEm : agora;

  if (endAt <= limite) return 'concluir';
  if (desbloqueou && agora - desbloqueadoEm > TOLERANCIA_DESBLOQUEIO_MS) return 'cancelar';
  return 'continuar';
}

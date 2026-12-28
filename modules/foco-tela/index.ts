import { requireOptionalNativeModule } from 'expo-modules-core';

export interface EstadoTela {
  /** false quando a plataforma ainda não detecta bloqueio (iOS, por enquanto). */
  suportado: boolean;
  /** A tela está ligada e interativa. */
  telaAcesa: boolean;
  /** A tela de bloqueio está ativa. */
  bloqueada: boolean;
  /** Horário (ms) em que a tela apagou pela última vez; 0 se nunca. */
  telaDesligadaEm: number;
  /** Horário (ms) do último desbloqueio do celular; 0 se nunca. */
  desbloqueadoEm: number;
}

interface FocoTelaNativo {
  estado(): EstadoTela;
  // Ausentes em builds antigos e no iOS.
  somLigado?(): boolean;
  prepararContagem?(fim: number, tarefa: string, pontos: string, aparencia: string): void;
  cancelarContagem?(): void;
}

// Opcional: sem o build nativo atualizado (ex.: Expo Go), o app segue sem o módulo.
const nativo = requireOptionalNativeModule<FocoTelaNativo>('FocoTela');

const SEM_SUPORTE: EstadoTela = {
  suportado: false,
  telaAcesa: true,
  bloqueada: false,
  telaDesligadaEm: 0,
  desbloqueadoEm: 0,
};

export function estadoTela(): EstadoTela {
  try {
    return nativo?.estado() ?? SEM_SUPORTE;
  } catch {
    return SEM_SUPORTE;
  }
}

/** false quando o celular está no silencioso ou só vibrando. Sem como saber (iOS), devolve true. */
export function somLigado(): boolean {
  try {
    return nativo?.somLigado?.() ?? true;
  } catch {
    return true;
  }
}

/**
 * Deixa pronta a notificação com o tempo que falta: ela aparece quando a tela apagar.
 * Chamar de novo atualiza os dados. Ver Documentacao/contagem-tela-bloqueada.md.
 */
export function prepararContagem(dados: { fim: number; tarefa: string; pontos: string; aparencia: string }): void {
  try {
    nativo?.prepararContagem?.(dados.fim, dados.tarefa, dados.pontos, dados.aparencia);
  } catch {
    // Sem a contagem, o foco segue normalmente.
  }
}

export function cancelarContagem(): void {
  try {
    nativo?.cancelarContagem?.();
  } catch {
    // Nada a cancelar.
  }
}

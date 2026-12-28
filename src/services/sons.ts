// Sons do app. Ver Documentacao/notificacoes.md.
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { somLigado } from '../../modules/foco-tela';
import { useAvisos } from '../store/avisos';

let peixe: AudioPlayer | null = null;

/**
 * Som de quando chega um peixe (Ponto de Foco) durante o foco. Nunca lança.
 * Não toca com o celular no silencioso e não interrompe a música de quem estuda ouvindo algo.
 */
export async function tocarPeixe(): Promise<void> {
  if (!useAvisos.getState().somDoPeixe || !somLigado()) return;
  try {
    if (!peixe) {
      await setAudioModeAsync({
        interruptionMode: 'mixWithOthers',
        playsInSilentMode: false,
        shouldPlayInBackground: false,
      });
      peixe = createAudioPlayer(require('../../assets/sons/peixe.wav'));
    } else {
      await peixe.seekTo(0);
    }
    peixe.play();
  } catch {
    // Sem som: o aviso na tela continua aparecendo.
  }
}

import { Apresentacao } from '../components/tutorial/Apresentacao';
import { marcarTutorialVisto } from '../services/tutorial';
import { useAuth } from '../store/auth';

/**
 * Tutorial da conta nova, logo depois de escolher o @. Aparece pela regra do layout principal
 * (logado, com @ e sem ter visto). Ao terminar ou pular, marca como visto e o app segue para as abas.
 * Ver Documentacao/tutorial.md.
 */
export default function TelaTutorial() {
  function terminar() {
    const perfil = useAuth.getState().perfil;
    // Muda na hora no aparelho (a regra do layout leva para as abas); o servidor grava em seguida.
    if (perfil) useAuth.setState({ perfil: { ...perfil, tutorialVistoEm: new Date().toISOString() } });
    void marcarTutorialVisto();
  }

  return <Apresentacao onFim={terminar} />;
}

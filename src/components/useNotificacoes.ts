import { clearLastNotificationResponseAsync, useLastNotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { agendarLembretes, destinoDe, prepararNotificacoes, registrarAparelho } from '../services/notificacoes';
import { useSessao } from '../store/sessao';

const focando = () => useSessao.getState().status === 'running';

/** Liga as notificações para quem está logado e abre a tela certa quando uma é tocada. */
export function useNotificacoes() {
  const router = useRouter();
  const resposta = useLastNotificationResponse();

  useEffect(() => {
    prepararNotificacoes(focando);
    const atualizar = () => {
      void agendarLembretes();
      void registrarAparelho();
    };
    atualizar();
    // Ao voltar para o app: a permissão ou o dia podem ter mudado.
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && !focando()) atualizar();
    });
    return () => assinatura.remove();
  }, []);

  useEffect(() => {
    if (!resposta) return;
    const destino = destinoDe(resposta);
    void clearLastNotificationResponseAsync();
    // Durante o foco, nada tira a pessoa do cronômetro.
    if (destino && !focando()) router.navigate(destino);
  }, [resposta, router]);
}

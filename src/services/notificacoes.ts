// Notificações do celular. Ver Documentacao/notificacoes.md.
// - Fim do foco e lembrete: agendados no próprio aparelho.
// - Amizades e amigos focando: enviados pelo servidor (migration 0019 e função enviar-avisos).
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { cancelarContagem } from '../../modules/foco-tela';
import { CANAIS, destinoValido, type Destino, proximosLembretes } from '../domain/avisos';
import { falas } from '../domain/mensagens';
import { diaLocal } from '../domain/tarefas';
import { useAvisos } from '../store/avisos';
import { supabase } from './supabase';

const ID_FIM = 'fim-do-foco';
const ID_LEMBRETE = 'lembrete-';
/** Endereço deste aparelho registrado no servidor, para apagar ao sair da conta. */
const CHAVE_TOKEN = 'foque-aparelho';

// Agendar e cancelar em sequência: "começou e desistiu" não pode deixar um aviso para trás.
let fila: Promise<unknown> = Promise.resolve();
function emOrdem(tarefa: () => Promise<unknown>): Promise<void> {
  const proxima = fila.then(tarefa).then(
    () => undefined,
    () => undefined, // Notificação nunca pode atrapalhar o foco.
  );
  fila = proxima;
  return proxima;
}

/**
 * Prepara as notificações ao abrir o app. `focando` diz se há um foco em andamento:
 * durante ele nada aparece por cima do cronômetro.
 */
export function prepararNotificacoes(focando: () => boolean): void {
  Notifications.setNotificationHandler({
    // Só é chamado com o app aberto na tela.
    handleNotification: async ({ request }) => {
      const mostrar = request.identifier !== ID_FIM && !request.identifier.startsWith(ID_LEMBRETE) && !focando();
      return { shouldShowBanner: mostrar, shouldShowList: mostrar, shouldPlaySound: false, shouldSetBadge: false };
    },
  });
  void emOrdem(async () => {
    // Os canais precisam existir antes de pedir a permissão (Android 13+).
    const { HIGH, DEFAULT } = AndroidImportance;
    await Notifications.setNotificationChannelAsync(CANAIS.foco, { name: 'Fim do foco', importance: HIGH });
    await Notifications.setNotificationChannelAsync(CANAIS.lembrete, { name: 'Lembrete para focar', importance: DEFAULT });
    await Notifications.setNotificationChannelAsync(CANAIS.amizades, { name: 'Pedidos de amizade', importance: DEFAULT });
    await Notifications.setNotificationChannelAsync(CANAIS.amigosFocando, { name: 'Amigos focando', importance: DEFAULT });
    // App reaberto sem foco em andamento: o aviso de um foco que se perdeu não vale mais.
    if (!focando()) {
      await Notifications.cancelScheduledNotificationAsync(ID_FIM);
      cancelarContagem();
    }
  });
}

export interface Permissao {
  concedida: boolean;
  /** false: a pessoa já recusou; só dá para ligar nas configurações do celular. */
  podePedir: boolean;
  /** false: o aviso de fim do foco pode atrasar alguns minutos (Android 12+). */
  horaExata: boolean;
}

export async function verPermissao(): Promise<Permissao> {
  try {
    const [geral, exata] = await Promise.all([
      Notifications.getPermissionsAsync(),
      Notifications.getExactAlarmPermissionsAsync(),
    ]);
    return { concedida: geral.granted, podePedir: geral.canAskAgain, horaExata: exata.granted };
  } catch {
    return { concedida: false, podePedir: false, horaExata: true };
  }
}

/** Mostra o pedido de permissão do celular. Nunca chamar durante um foco: a janela tira o app da frente. */
export async function pedirPermissao(): Promise<Permissao> {
  await fila;
  try {
    await Notifications.requestPermissionsAsync();
  } catch {
    // Segue com a situação atual.
  }
  return verPermissao();
}

/** Abre a tela do Android que libera avisos no minuto certo. */
export async function pedirHoraExata(): Promise<void> {
  try {
    await Notifications.requestExactAlarmPermissionsAsync();
  } catch {
    // Continua com o aviso aproximado.
  }
}

/** Agenda o aviso de fim do foco. Ele só aparece com a tela bloqueada ou o app em segundo plano. */
export function agendarFimDoFoco(fim: number): void {
  if (!useAvisos.getState().fimDoFoco) return;
  void emOrdem(() =>
    Notifications.scheduleNotificationAsync({
      identifier: ID_FIM,
      content: {
        title: 'Acabou o tempo do foco! 🧊',
        body: 'Abra o Foque para ver o resultado.',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fim, channelId: CANAIS.foco },
    }),
  );
}

/** O foco terminou, de qualquer forma: tira o aviso agendado e o que já apareceu. */
export function cancelarFimDoFoco(): void {
  void emOrdem(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID_FIM);
    await Notifications.dismissNotificationAsync(ID_FIM);
  });
}

/** Refaz os próximos lembretes conforme as escolhas. Chamar ao abrir o app e depois de cada foco. */
export function agendarLembretes(): Promise<void> {
  return emOrdem(async () => {
    const agendadas = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      agendadas
        .filter((n) => n.identifier.startsWith(ID_LEMBRETE))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    const { lembrete, horario, inicioLembrete, ultimoFoco } = useAvisos.getState();
    if (!lembrete || !inicioLembrete) return;
    const agora = Date.now();
    const datas = proximosLembretes({
      agora,
      minutos: horario,
      primeiroDia: inicioLembrete,
      focouHoje: ultimoFoco === diaLocal(agora),
    });
    for (const [i, date] of datas.entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${ID_LEMBRETE}${i}`,
        content: { title: 'Hora de focar?', body: falas.lembrete(), data: { url: '/' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CANAIS.lembrete },
      });
    }
  });
}

/**
 * Registra este aparelho no servidor, com o que a pessoa quer receber dos amigos.
 * Sem permissão, sem Firebase no build ou sem conexão, não faz nada.
 */
export async function registrarAparelho(): Promise<void> {
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (typeof token !== 'string') return;
    const { amizades, amigosFocando } = useAvisos.getState();
    const { error } = await supabase.rpc('registrar_aparelho', {
      p_token: token,
      p_amizades: amizades,
      p_focos: amigosFocando,
      p_fuso_minutos: -new Date().getTimezoneOffset(),
    });
    if (!error) localStorage.setItem(CHAVE_TOKEN, token);
  } catch {
    // Tenta de novo na próxima vez que o app abrir.
  }
}

/** Ao sair da conta: este aparelho não recebe mais nada dela. Chamar antes de encerrar a sessão. */
export async function desligarNotificacoes(): Promise<void> {
  void emOrdem(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });
  const token = localStorage.getItem(CHAVE_TOKEN);
  if (!token) return;
  localStorage.removeItem(CHAVE_TOKEN);
  try {
    // Invalida o endereço no Firebase: vale mesmo se o servidor do Foque não responder.
    await Promise.all([
      supabase.rpc('remover_aparelho', { p_token: token }),
      Notifications.unregisterForNotificationsAsync(),
    ]);
  } catch {
    // Sem conexão: o próximo login neste aparelho troca o dono do endereço.
  }
}

/** Tela que a notificação tocada abre, ou null. */
export function destinoDe(resposta: Notifications.NotificationResponse): Destino | null {
  if (resposta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return null;
  return destinoValido(resposta.notification.request.content.data?.url);
}

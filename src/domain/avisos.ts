// Regras das notificações. Funções puras. Ver Documentacao/notificacoes.md.
import { diaLocal } from './tarefas';

/** Canais do Android. A função enviar-avisos (Supabase) usa os mesmos nomes. */
export const CANAIS = {
  foco: 'foco',
  lembrete: 'lembrete',
  amizades: 'amizades',
  amigosFocando: 'amigos-focando',
} as const;

/** Telas que uma notificação pode abrir. */
export const DESTINOS = ['/', '/amigos', '/notificacoes'] as const;
export type Destino = (typeof DESTINOS)[number];

export function destinoValido(url: unknown): Destino | null {
  return DESTINOS.find((d) => d === url) ?? null;
}

/** Horário do lembrete, em minutos desde a meia-noite. */
export const HORARIO_PADRAO = 19 * 60;
export const HORARIO_MINIMO = 6 * 60;
export const HORARIO_MAXIMO = 22 * 60;
const PASSO_HORARIO = 30;

export function ajustarHorario(minutos: number, direcao: 1 | -1): number {
  return Math.min(HORARIO_MAXIMO, Math.max(HORARIO_MINIMO, minutos + direcao * PASSO_HORARIO));
}

/** 1170 → "19:30". */
export function textoHorario(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

/** O lembrete vem dia sim, dia não. */
const INTERVALO_DIAS = 2;
/** Quantos lembretes ficam agendados. Quem some do app para de receber depois de duas semanas. */
export const LEMBRETES_AGENDADOS = 7;

function noDia(base: Date, dias: number, minutos: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias, Math.floor(minutos / 60), minutos % 60);
}

/** Dia do primeiro lembrete ao ligar: hoje, ou amanhã se o horário já passou. "AAAA-MM-DD". */
export function primeiroDia(agora: number, minutos: number): string {
  const hoje = noDia(new Date(agora), 0, minutos);
  return diaLocal(hoje.getTime() > agora ? agora : noDia(new Date(agora), 1, minutos).getTime());
}

/** Próximos lembretes, dia sim, dia não, a partir do primeiro dia. Pula hoje se a pessoa já focou. */
export function proximosLembretes(params: {
  agora: number;
  minutos: number;
  primeiroDia: string;
  focouHoje: boolean;
}): Date[] {
  const { agora, minutos, focouHoje } = params;
  const [ano, mes, dia] = params.primeiroDia.split('-').map(Number);
  const hoje = new Date(agora);
  // Em UTC para o horário de verão não mudar a conta de dias.
  const passados = Math.round(
    (Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - Date.UTC(ano, mes - 1, dia)) / 86_400_000,
  );
  const datas: Date[] = [];
  for (let d = Math.max(0, -passados); datas.length < LEMBRETES_AGENDADOS; d++) {
    if ((passados + d) % INTERVALO_DIAS !== 0) continue;
    if (d === 0 && focouHoje) continue;
    const data = noDia(hoje, d, minutos);
    if (data.getTime() > agora) datas.push(data);
  }
  return datas;
}

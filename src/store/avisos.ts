import 'expo-sqlite/localStorage/install';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { HORARIO_PADRAO, primeiroDia } from '../domain/avisos';

/** O que a pessoa pode ligar e desligar na tela Notificações. */
export type ChaveAviso = 'contagem' | 'fimDoFoco' | 'lembrete' | 'amizades' | 'amigosFocando' | 'somDoPeixe';

interface AvisosState extends Record<ChaveAviso, boolean> {
  /** Horário do lembrete, em minutos desde a meia-noite. */
  horario: number;
  /** Dia do primeiro lembrete ("AAAA-MM-DD"): define quais são os dias "sim". */
  inicioLembrete: string | null;
  /** Último dia com foco concluído neste aparelho ("AAAA-MM-DD"): nele não há lembrete. */
  ultimoFoco: string | null;
  /** Já respondeu o cartão da aba Focar que oferece as notificações. */
  conviteRespondido: boolean;
  mudar: (chave: ChaveAviso, ligado: boolean) => void;
  mudarHorario: (minutos: number) => void;
}

/** Escolhas de notificação. Ficam no aparelho. Ver Documentacao/notificacoes.md. */
export const useAvisos = create<AvisosState>()(
  persist(
    (set) => ({
      contagem: true,
      fimDoFoco: true,
      lembrete: false,
      amizades: true,
      amigosFocando: true,
      somDoPeixe: true,
      horario: HORARIO_PADRAO,
      inicioLembrete: null,
      ultimoFoco: null,
      conviteRespondido: false,

      mudar: (chave, ligado) =>
        set((s) => ({
          [chave]: ligado,
          ...(chave === 'lembrete' && ligado ? { inicioLembrete: primeiroDia(Date.now(), s.horario) } : null),
        })),
      mudarHorario: (minutos) => set({ horario: minutos, inicioLembrete: primeiroDia(Date.now(), minutos) }),
    }),
    { name: 'foque-avisos', storage: createJSONStorage(() => localStorage) },
  ),
);

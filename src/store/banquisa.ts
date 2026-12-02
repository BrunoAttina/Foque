import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface BanquisaState {
  /** A pessoa escondeu a Banquisa do Foco na tela da sessão (volta o mascote). Fica no aparelho. */
  recolhida: boolean;
  alternar: () => void;
}

export const useBanquisa = create<BanquisaState>()(
  persist(
    (set) => ({
      recolhida: false,
      alternar: () => set((estado) => ({ recolhida: !estado.recolhida })),
    }),
    {
      name: 'foque-banquisa',
      // localStorage do expo-sqlite (instalado em src/services/supabase.ts).
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

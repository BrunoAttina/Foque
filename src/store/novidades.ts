import 'expo-sqlite/localStorage/install';

import { create } from 'zustand';

import { NOVIDADES } from '../domain/novidades';

/** Guarda a versão em que a pessoa marcou "Não mostrar de novo". Vale para o aparelho. */
const CHAVE = 'foque-novidades-dispensadas';

interface NovidadesState {
  /** false: já fechou nesta abertura do app, ou pediu para só ver na próxima atualização. */
  mostrar: boolean;
  fechar: (naoMostrarDeNovo: boolean) => void;
}

export const useNovidades = create<NovidadesState>((set) => ({
  mostrar: localStorage.getItem(CHAVE) !== NOVIDADES.versao,

  fechar: (naoMostrarDeNovo) => {
    if (naoMostrarDeNovo) localStorage.setItem(CHAVE, NOVIDADES.versao);
    set({ mostrar: false });
  },
}));

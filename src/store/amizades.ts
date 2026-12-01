import { create } from 'zustand';

import { contarNotificacoes } from '../services/amizades';

interface AmizadesState {
  /** Pedidos recebidos esperando resposta + respostas novas aos pedidos enviados. */
  notificacoes: number;
  /** Busca o número no servidor. Sem conexão, mantém o último. */
  atualizar: () => Promise<void>;
  limpar: () => void;
}

/** Número do sino de notificações de amizade (aba Amigos e ícone da aba). */
export const useAmizades = create<AmizadesState>()((set) => ({
  notificacoes: 0,
  atualizar: async () => {
    const total = await contarNotificacoes();
    if (total !== null) set({ notificacoes: total });
  },
  limpar: () => set({ notificacoes: 0 }),
}));

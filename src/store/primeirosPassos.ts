import { create } from 'zustand';

import { buscarPrimeirosPassos, dispensarPassos, type PrimeirosPassos } from '../services/tutorial';
import { useAuth } from './auth';
import { useLoja } from './loja';

interface PrimeirosPassosState {
  /** null = ainda não carregou (ou não deu para buscar). */
  dados: PrimeirosPassos | null;
  /** A busca mais recente deu as moedas: o cartão comemora. */
  comemorar: boolean;
  /** Busca a situação no servidor (que também dá as moedas quando tudo está feito). */
  carregar: () => Promise<void>;
  /** Fecha o cartão de vez. */
  dispensar: () => void;
  limpar: () => void;
}

/** Primeiros passos do tutorial (cartão da aba Focar). Ver Documentacao/tutorial.md. */
export const usePrimeirosPassos = create<PrimeirosPassosState>((set, get) => ({
  dados: null,
  comemorar: false,

  carregar: async () => {
    const perfil = useAuth.getState().perfil;
    // Quem já fechou o cartão (ou tinha conta antes do tutorial) não busca nada.
    if (!perfil || perfil.passosDispensadosEm !== null) return;
    const dados = await buscarPrimeirosPassos();
    if (!dados) return;
    set({ dados, comemorar: get().comemorar || dados.recompensaAgora });
    // As moedas entraram na carteira: atualiza o saldo do cabeçalho.
    if (dados.recompensaAgora) void useLoja.getState().carregar(perfil.id);
  },

  dispensar: () => {
    const { dados } = get();
    set({ dados: dados ? { ...dados, dispensado: true } : dados, comemorar: false });
    const perfil = useAuth.getState().perfil;
    if (perfil) {
      useAuth.setState({ perfil: { ...perfil, passosDispensadosEm: new Date().toISOString() } });
    }
    void dispensarPassos();
  },

  limpar: () => set({ dados: null, comemorar: false }),
}));

// Trocou de conta (ou saiu): o cartão é de outra pessoa, limpa.
useAuth.subscribe((estado, anterior) => {
  if (estado.session?.user.id !== anterior.session?.user.id) usePrimeirosPassos.getState().limpar();
});

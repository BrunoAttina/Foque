import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { buscarPerfil, type Perfil } from '../services/auth';
import { sincronizar } from '../services/sincronizacao';
import { lerSessaoSalva, supabase } from '../services/supabase';
import { useAmizades } from './amizades';
import { useLoja } from './loja';
import { useSessao } from './sessao';
import { useTarefas } from './tarefas';

/** Limpa o que é de outra conta ao trocar de usuário. */
function limparDadosLocais() {
  useTarefas.getState().limpar();
  useLoja.getState().limpar();
  useAmizades.getState().limpar();
  useSessao.setState({
    status: 'idle',
    sessaoId: null,
    tarefa: null,
    inicio: null,
    endAt: null,
    fim: null,
    motivoCancelamento: null,
    pontosUltimaSessao: 0,
    pontosTotais: 0,
  });
}

/** Último perfil e pontos vistos, para abrir o app sem internet. */
interface CopiaLocal {
  perfil: Perfil;
  pontos: number;
}

const CHAVE_COPIA = 'foque-conta';

function lerCopiaLocal(userId: string): CopiaLocal | null {
  try {
    const copia = JSON.parse(localStorage.getItem(CHAVE_COPIA) ?? 'null') as CopiaLocal | null;
    return copia?.perfil?.id === userId ? copia : null;
  } catch {
    return null;
  }
}

function salvarCopiaLocal() {
  const { session, perfil } = useAuth.getState();
  // Sem @ não guarda: sem internet, a pessoa não conseguiria escolher um.
  if (!session || !perfil?.username || perfil.id !== session.user.id) return;
  const copia: CopiaLocal = { perfil, pontos: useSessao.getState().pontosTotais };
  localStorage.setItem(CHAVE_COPIA, JSON.stringify(copia));
}

interface AuthState {
  /** true até a sessão salva no aparelho ser lida pela primeira vez. */
  carregando: boolean;
  session: Session | null;
  /** undefined = ainda não carregado; null = sem perfil. */
  perfil: Perfil | null | undefined;
  /** true enquanto "Esqueci minha senha" espera a senha nova: há sessão, mas o app não abre ainda. */
  recuperandoSenha: boolean;
  /** Começa a ouvir mudanças de login. Retorna a função para parar. */
  iniciar: () => () => void;
  recarregarPerfil: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => {
  async function carregarPerfil(session: Session | null) {
    if (!session) {
      set({ perfil: null });
      return;
    }
    try {
      set({ perfil: await buscarPerfil(session.user.id) });
    } catch {
      // Sem conexão: usa a cópia do aparelho. Sem ela, a tela de @ permite tentar de novo.
      set({ perfil: lerCopiaLocal(session.user.id)?.perfil ?? null });
    }
  }

  return {
    carregando: true,
    session: null,
    perfil: undefined,
    recuperandoSenha: false,

    iniciar: () => {
      // Quem já usou o app neste aparelho entra na hora, com ou sem internet. Com o acesso
      // vencido e sem rede, o Supabase levaria uns 30 s tentando renovar antes de responder.
      const salva = lerSessaoSalva();
      const copia = salva && lerCopiaLocal(salva.user.id);
      if (salva && copia) {
        useSessao.setState({ pontosTotais: copia.pontos });
        set({ session: salva, perfil: copia.perfil, carregando: false });
      }

      // true: abriu sem conseguir renovar o acesso; ao renovar, busca tudo de novo.
      let esperandoRede = false;

      // INITIAL_SESSION chega depois de o Supabase ler (e, se preciso, renovar) a sessão salva.
      const { data } = supabase.auth.onAuthStateChange((evento, recebida) => {
        const inicial = evento === 'INITIAL_SESSION';
        // Veio null, mas a sessão continua guardada: faltou internet, a pessoa não saiu da conta.
        const session = recebida ?? (inicial ? lerSessaoSalva() : null);
        const voltouRede = esperandoRede && recebida !== null;
        esperandoRede = inicial && session !== null && recebida === null;

        const anterior = get().session?.user.id;
        const mudouUsuario = anterior !== session?.user.id;
        set({ session });
        if (!session) localStorage.removeItem(CHAVE_COPIA);

        // Só recarrega o perfil quando muda o usuário (não a cada renovação de token).
        if (!inicial && !mudouUsuario && !voltouRede) return;
        if (mudouUsuario && (!inicial || anterior)) limparDadosLocais();
        if (mudouUsuario) set({ perfil: undefined });

        // Fora do callback: o Supabase recomenda não chamar a API dentro dele.
        setTimeout(async () => {
          await carregarPerfil(session);
          set({ carregando: false });
          // Envia sessões que ficaram na fila, traz os pontos e as tarefas do servidor.
          if (session) {
            sincronizar(session.user.id);
            useTarefas.getState().carregar(session.user.id);
          }
        }, 0);
      });

      return () => data.subscription.unsubscribe();
    },

    recarregarPerfil: () => carregarPerfil(get().session),
  };
});

// Mantém a cópia do aparelho em dia com o que está na tela.
useAuth.subscribe((estado, antes) => {
  if (estado.perfil !== antes.perfil) salvarCopiaLocal();
});
useSessao.subscribe((estado, antes) => {
  if (estado.pontosTotais !== antes.pontosTotais) salvarCopiaLocal();
});

import { create } from 'zustand';

import { cancelarContagem } from '../../modules/foco-tela';
import { novoUuid } from '../domain/id';
import { pontosDaSessao } from '../domain/pontos';
import { diaLocal } from '../domain/tarefas';
import { encerrarFocoAtivo, publicarFocoAtivo } from '../services/focoAtivo';
import { agendarFimDoFoco, agendarLembretes, cancelarFimDoFoco } from '../services/notificacoes';
import { useAvisos } from './avisos';
import { useLoja } from './loja';
import { type Tarefa, useTarefas } from './tarefas';

export type StatusSessao = 'idle' | 'running' | 'done' | 'cancelled';
export type MotivoCancelamento = 'saiu' | 'desistiu';

interface SessaoState {
  status: StatusSessao;
  /** Id da sessão atual ou da última. Enviado ao servidor para evitar duplicidade. */
  sessaoId: string | null;
  /** Tarefa da sessão atual ou da última sessão. */
  tarefa: Tarefa | null;
  /** Horário (ms) em que a sessão começou. */
  inicio: number | null;
  /** Horário (ms) em que a sessão termina. Só existe enquanto a sessão está rodando. */
  endAt: number | null;
  /** Horário (ms) em que a sessão foi concluída ou cancelada. */
  fim: number | null;
  motivoCancelamento: MotivoCancelamento | null;
  /** Pontos ganhos na última sessão concluída. */
  pontosUltimaSessao: number;
  /**
   * Pontos de Foco que os amigos deram neste foco (+1 de cada). Só valem se ele for concluído:
   * entram em pontosUltimaSessao na conclusão. Ver Documentacao/banquisa-do-foco.md.
   */
  pontosDeAmigos: number;
  /** Soma pontos recebidos de amigos durante o foco em andamento. */
  somarPontosDeAmigos: (quantidade: number) => void;
  /** Pontos do servidor + pontos ainda na fila offline. */
  pontosTotais: number;
  iniciar: (tarefa: Tarefa, agora: number) => void;
  cancelar: (motivo: MotivoCancelamento) => void;
  concluir: () => void;
}

export const useSessao = create<SessaoState>((set, get) => ({
  status: 'idle',
  sessaoId: null,
  tarefa: null,
  inicio: null,
  endAt: null,
  fim: null,
  motivoCancelamento: null,
  pontosUltimaSessao: 0,
  pontosDeAmigos: 0,
  pontosTotais: 0,

  iniciar: (tarefa, agora) => {
    const sessaoId = novoUuid();
    set({
      status: 'running',
      sessaoId,
      tarefa,
      inicio: agora,
      endAt: agora + tarefa.duracaoMinutos * 60 * 1000,
      fim: null,
      motivoCancelamento: null,
      pontosUltimaSessao: 0,
      pontosDeAmigos: 0,
    });
    // Avisa os amigos, em segundo plano. Nunca lança e não segura a tela.
    void publicarFocoAtivo(tarefa.nome, tarefa.duracaoMinutos, sessaoId);
    agendarFimDoFoco(agora + tarefa.duracaoMinutos * 60 * 1000);
  },

  somarPontosDeAmigos: (quantidade) => {
    if (get().status !== 'running' || quantidade <= 0) return;
    set((estado) => ({ pontosDeAmigos: estado.pontosDeAmigos + quantidade }));
  },

  cancelar: (motivo) => {
    if (get().status !== 'running') return;
    set({
      status: 'cancelled',
      endAt: null,
      fim: Date.now(),
      motivoCancelamento: motivo,
      pontosUltimaSessao: 0,
    });
    void encerrarFocoAtivo();
    cancelarFimDoFoco();
    cancelarContagem();
  },

  concluir: () => {
    const { status, tarefa } = get();
    if (status !== 'running' || !tarefa) return;
    // Os pontos dos amigos só valem porque o foco foi concluído (o servidor faz a mesma conta).
    const ganhos = pontosDaSessao(tarefa.duracaoMinutos) + get().pontosDeAmigos;
    // Soma na hora (otimista); o valor do servidor substitui depois do envio.
    set((estado) => ({
      status: 'done',
      endAt: null,
      fim: Date.now(),
      pontosUltimaSessao: ganhos,
      pontosTotais: estado.pontosTotais + ganhos,
    }));
    // Cada ponto vale uma moeda. Também otimista; o saldo do servidor substitui depois.
    useLoja.setState((estado) => ({ moedas: estado.moedas + ganhos }));
    // O foco de uma vez sai da lista; o diário fica marcado como feito hoje.
    useTarefas.getState().concluir(tarefa.id, Date.now());
    void encerrarFocoAtivo();
    cancelarFimDoFoco();
    cancelarContagem();
    // Já focou hoje: o lembrete de hoje não precisa mais tocar.
    useAvisos.setState({ ultimoFoco: diaLocal(Date.now()) });
    void agendarLembretes();
  },
}));

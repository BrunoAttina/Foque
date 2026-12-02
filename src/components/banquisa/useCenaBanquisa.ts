import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { atualizarCena, avancarCena, CENA_VAZIA, type EstadoCena } from '../../domain/banquisa';
import { listarFocandoAgora } from '../../services/focoAtivo';
import { type ForcaRecebida, receberForcas } from '../../services/reacoes';
import { buscarNiveis } from '../../services/social';

/** De quanto em quanto tempo a lista de amigos focando é buscada de novo. */
export const INTERVALO_BUSCA_MS = 20_000;
/** Ritmo do relógio da cena (chegadas, saídas e tempo restante no balão). */
const PASSO_MS = 500;

export interface CenaBanquisa {
  cena: EstadoCena;
  /** Nível de cada amigo (id → nível), para o balão. */
  niveis: Record<string, number>;
  /** Relógio da cena, em ms. */
  agora: number;
  /** Reações "Força!" recebidas que ainda não foram mostradas, da mais antiga para a mais nova. */
  forcas: ForcaRecebida[];
  /** Tira da fila a reação que já foi mostrada. */
  dispensarForca: () => void;
  /** Todas as reações recebidas neste foco, da mais nova para a mais antiga (a lista abaixo da cena). */
  recebidas: ForcaNaLista[];
}

export interface ForcaNaLista extends ForcaRecebida {
  /** Quando chegou ao aparelho, em ms. */
  em: number;
}

/**
 * Dados da Banquisa do Foco enquanto a tela da sessão está aberta:
 * amigos focando (a cada 20 s), níveis e reações recebidas.
 * Com o app fora da tela (tela bloqueada), não busca nada; ao voltar, busca na hora.
 */
export function useCenaBanquisa(): CenaBanquisa {
  const [cena, setCena] = useState<EstadoCena>(CENA_VAZIA);
  const [niveis, setNiveis] = useState<Record<string, number>>({});
  const [forcas, setForcas] = useState<ForcaRecebida[]>([]);
  const [recebidas, setRecebidas] = useState<ForcaNaLista[]>([]);
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    let cancelado = false;
    let buscando = false;
    const comNivel = new Set<string>();

    async function buscar() {
      if (buscando || AppState.currentState !== 'active') return;
      buscando = true;
      try {
        const [lista, novas] = await Promise.all([
          listarFocandoAgora().catch(() => null),
          receberForcas(),
        ]);
        if (cancelado) return;
        if (novas.length > 0) {
          setForcas((fila) => [...fila, ...novas]);
          const em = Date.now();
          setRecebidas((lista) => [...novas.map((f) => ({ ...f, em })).reverse(), ...lista]);
        }
        // Falhou: mantém a cena como está (ninguém "cai na água" por falta de conexão).
        if (!lista) return;
        setCena((atual) => atualizarCena(atual, lista, Date.now()));

        const semNivel = lista.map((f) => f.userId).filter((id) => !comNivel.has(id));
        if (semNivel.length === 0) return;
        semNivel.forEach((id) => comNivel.add(id));
        const encontrados = await buscarNiveis(semNivel);
        if (!cancelado) setNiveis((atuais) => ({ ...atuais, ...encontrados }));
      } finally {
        buscando = false;
      }
    }

    void buscar();
    const intervalo = setInterval(() => void buscar(), INTERVALO_BUSCA_MS);
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void buscar();
    });
    return () => {
      cancelado = true;
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, []);

  useEffect(() => {
    const relogio = setInterval(() => {
      const momento = Date.now();
      setAgora(momento);
      setCena((atual) => avancarCena(atual, momento));
    }, PASSO_MS);
    return () => clearInterval(relogio);
  }, []);

  const dispensarForca = useCallback(() => setForcas((fila) => fila.slice(1)), []);

  return { cena, niveis, agora, forcas, dispensarForca, recebidas };
}

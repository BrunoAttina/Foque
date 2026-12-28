import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { atualizarCena, avancarCena, CENA_VAZIA, type EstadoCena } from '../../domain/banquisa';
import { listarFocandoAgora } from '../../services/focoAtivo';
import { type PontoRecebido, receberPontos } from '../../services/pontosDeAmigos';
import { buscarNiveis } from '../../services/social';
import { tocarPeixe } from '../../services/sons';
import { useSessao } from '../../store/sessao';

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
  /** Pontos de Foco recebidos que ainda não foram avisados, do mais antigo para o mais novo. */
  avisos: PontoRecebido[];
  /** Tira da fila o aviso que já foi mostrado. */
  dispensarAviso: () => void;
  /** Todos os pontos recebidos neste foco, do mais novo para o mais antigo (o cartão abaixo da cena). */
  recebidos: PontoNaLista[];
}

export interface PontoNaLista extends PontoRecebido {
  /** Quando chegou ao aparelho, em ms. */
  em: number;
}

/**
 * Dados da Banquisa do Foco enquanto a tela da sessão está aberta:
 * amigos focando (a cada 20 s), níveis e Pontos de Foco recebidos.
 * Com o app fora da tela (tela bloqueada), não busca nada; ao voltar, busca na hora.
 */
export function useCenaBanquisa(): CenaBanquisa {
  const [cena, setCena] = useState<EstadoCena>(CENA_VAZIA);
  const [niveis, setNiveis] = useState<Record<string, number>>({});
  const [avisos, setAvisos] = useState<PontoRecebido[]>([]);
  const [recebidos, setRecebidos] = useState<PontoNaLista[]>([]);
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
          receberPontos(),
        ]);
        if (cancelado) return;
        if (novas.length > 0) {
          // Entram na recompensa se o foco for concluído.
          useSessao.getState().somarPontosDeAmigos(novas.length);
          setAvisos((fila) => [...fila, ...novas]);
          // Um som por chegada, mesmo que venham vários peixes juntos.
          void tocarPeixe();
          const em = Date.now();
          setRecebidos((lista) => [...novas.map((p) => ({ ...p, em })).reverse(), ...lista]);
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

  const dispensarAviso = useCallback(() => setAvisos((fila) => fila.slice(1)), []);

  return { cena, niveis, agora, avisos, dispensarAviso, recebidos };
}

// Tutorial: apresentação e Primeiros passos. Ver Documentacao/tutorial.md e
// supabase/migrations/0014_tutorial.sql. Nada aqui lança: o tutorial nunca pode travar o app.
import { supabase } from './supabase';

/** Os 4 Primeiros passos, na ordem em que aparecem no cartão. */
export const PASSOS = ['criar_foco', 'concluir_foco', 'adicionar_amigo', 'conhecer_loja'] as const;
export type Passo = (typeof PASSOS)[number];

export interface PrimeirosPassos {
  feitos: Record<Passo, boolean>;
  /** Moedas da recompensa ao completar tudo. */
  moedas: number;
  /** A recompensa já foi dada. */
  recompensado: boolean;
  /** true só na busca que deu as moedas (para o app comemorar e atualizar o saldo). */
  recompensaAgora: boolean;
  /** A pessoa fechou o cartão. */
  dispensado: boolean;
}

/** Marca que a pessoa viu (ou pulou) a apresentação. */
export async function marcarTutorialVisto(): Promise<void> {
  try {
    await supabase.rpc('marcar_tutorial_visto');
  } catch {
    // Sem conexão: na próxima abertura do app a apresentação aparece de novo.
  }
}

/** Marca um passo que só o app percebe (abrir a Loja). */
export async function marcarPasso(passo: 'conhecer_loja'): Promise<void> {
  try {
    await supabase.rpc('marcar_passo', { p_passo: passo });
  } catch {
    // Sem conexão: marca na próxima vez que a pessoa abrir a Loja.
  }
}

/** Fecha o cartão de Primeiros passos de vez. */
export async function dispensarPassos(): Promise<void> {
  try {
    await supabase.rpc('dispensar_passos');
  } catch {
    // Sem conexão: o cartão volta na próxima abertura; fechar de novo resolve.
  }
}

interface Resposta {
  criar_foco: boolean;
  concluir_foco: boolean;
  adicionar_amigo: boolean;
  conhecer_loja: boolean;
  moedas: number;
  recompensa_em: string | null;
  recompensa_agora: boolean;
  dispensado_em: string | null;
}

/** Situação dos Primeiros passos. null se não deu para buscar (sem conexão ou banco sem a 0014). */
export async function buscarPrimeirosPassos(): Promise<PrimeirosPassos | null> {
  try {
    const { data, error } = await supabase.rpc('meus_primeiros_passos');
    if (error || !data) return null;
    const r = data as Resposta;
    return {
      feitos: {
        criar_foco: !!r.criar_foco,
        concluir_foco: !!r.concluir_foco,
        adicionar_amigo: !!r.adicionar_amigo,
        conhecer_loja: !!r.conhecer_loja,
      },
      moedas: r.moedas ?? 10,
      recompensado: r.recompensa_em !== null,
      recompensaAgora: !!r.recompensa_agora,
      dispensado: r.dispensado_em !== null,
    };
  } catch {
    return null;
  }
}

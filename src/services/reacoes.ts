// Reações "Força! 🐟" da Banquisa do Foco: um amigo manda força para quem está focando.
// Ver Documentacao/banquisa-do-foco.md e supabase/migrations/0012_reacoes_forca.sql.
import { supabase } from './supabase';

export class ErroReacao extends Error {}

/** 'repetida': você já tinha mandado força nesta sessão de foco do amigo. */
export type ResultadoForca = 'enviada' | 'repetida';

/** Manda "Força! 🐟" para um amigo que está focando agora. Lança ErroReacao se falhar. */
export async function mandarForca(destinatarioId: string): Promise<ResultadoForca> {
  let resposta: Awaited<ReturnType<typeof chamar>>;
  try {
    resposta = await chamar(destinatarioId);
  } catch {
    throw new ErroReacao('Não deu para mandar força. Verifique sua conexão.');
  }
  const { data, error } = resposta;
  if (error) {
    if (error.code === '22023') throw new ErroReacao('Esse foco já acabou.');
    if (error.code === '42501') throw new ErroReacao('Só dá para mandar força para amigos.');
    throw new ErroReacao('Não deu para mandar força. Tente de novo.');
  }
  return data === 'repetida' ? 'repetida' : 'enviada';
}

function chamar(destinatarioId: string) {
  return supabase.rpc('mandar_forca', { p_destinatario: destinatarioId });
}

export interface ForcaRecebida {
  id: string;
  /** @ de quem mandou. */
  username: string;
  /** Aparência do Foque de quem mandou (a "foto" do perfil), se deu para buscar. */
  aparencia: string | null;
}

/**
 * Reações novas recebidas no foco atual (e já as marca como vistas).
 * Nunca lança: sem conexão, devolve lista vazia e elas chegam na próxima busca.
 */
export async function receberForcas(): Promise<ForcaRecebida[]> {
  try {
    const { data, error } = await supabase.rpc('receber_forcas');
    if (error) return [];
    const linhas = ((data ?? []) as { id: string; username: string | null }[]).filter(
      (linha): linha is { id: string; username: string } => !!linha.username,
    );
    const aparencias = await buscarAparencias(linhas.map((l) => l.username));
    return linhas.map((linha) => ({
      id: linha.id,
      username: linha.username,
      aparencia: aparencias[linha.username] ?? null,
    }));
  } catch {
    return [];
  }
}

/** Aparência de cada @ (para a carinha na lista). Sem conexão, volta vazio: a lista mostra a inicial. */
async function buscarAparencias(usernames: string[]): Promise<Record<string, string>> {
  const unicos = [...new Set(usernames)];
  if (unicos.length === 0) return {};
  try {
    const { data, error } = await supabase.from('profiles').select('username, aparencia').in('username', unicos);
    if (error) return {};
    const resultado: Record<string, string> = {};
    for (const p of (data ?? []) as { username: string | null; aparencia: string }[]) {
      if (p.username) resultado[p.username] = p.aparencia;
    }
    return resultado;
  } catch {
    return {};
  }
}

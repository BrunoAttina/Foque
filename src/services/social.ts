// Busca de pessoas, nível público e pontos (só de amigos). Amizades ficam em ./amizades.ts.
// O que cada um pode ver é garantido pelo RLS (migrations 0001 e 0011).
import { mensagemDeFalha } from './falhas';
import { supabase } from './supabase';

export interface Pessoa {
  id: string;
  username: string;
  /** Aparência do Foque em uso (a "foto" do perfil). Ids de src/domain/aparencias.ts. */
  aparencia: string;
}

export interface PessoaComProgresso extends Pessoa {
  pontosTotais: number;
}

export class ErroSocial extends Error {}

function falhou(error: { code?: string } | null): never | void {
  if (error) throw new ErroSocial(mensagemDeFalha('Não foi possível carregar.', error));
}

/** Escapa os curingas do LIKE ("_" é válido no @, então precisa ser literal). */
function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Pessoas cujo @ começa com o termo, sem incluir você. */
export async function buscarPessoas(termo: string, meuId: string): Promise<Pessoa[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, aparencia')
    .ilike('username', `${escaparLike(termo)}%`)
    .neq('id', meuId)
    .order('username')
    .limit(20);
  falhou(error);
  return (data ?? []) as Pessoa[];
}

export async function buscarPessoaPorUsername(username: string): Promise<Pessoa | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, aparencia')
    .eq('username', username)
    .maybeSingle();
  falhou(error);
  return data as Pessoa | null;
}

/** Pontos de foco de alguém. null se você não pode ver (não é amigo da pessoa). */
export async function buscarPontos(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('progress')
    .select('pontos_totais')
    .eq('user_id', userId)
    .maybeSingle();
  falhou(error);
  return data ? (data.pontos_totais as number) : null;
}

/**
 * Nível de foco de cada pessoa pedida, por id. O nível é público; os pontos, não.
 * Nunca lança: se falhar, devolve o que conseguiu (a tela só fica sem o nível).
 */
export async function buscarNiveis(ids: string[]): Promise<Record<string, number>> {
  const niveis: Record<string, number> = {};
  if (ids.length === 0) return niveis;
  try {
    const { data, error } = await supabase.rpc('niveis_de', { p_ids: ids.slice(0, 100) });
    if (error) return niveis;
    for (const linha of (data ?? []) as { user_id: string; nivel: number }[]) {
      niveis[linha.user_id] = linha.nivel;
    }
  } catch {
    // Sem conexão: fica sem o nível.
  }
  return niveis;
}

/** Define no servidor a aparência em uso (a "foto" do perfil). Nunca lança: sem conexão, fica só no aparelho. */
export async function publicarAparencia(aparencia: string): Promise<void> {
  try {
    await supabase.rpc('definir_aparencia', { p_aparencia: aparencia });
  } catch {
    // Sem conexão: tenta de novo na próxima abertura do app.
  }
}

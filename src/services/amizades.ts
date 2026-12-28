// Amizades: pedir, aceitar ou recusar, cancelar e desfazer (migration 0011).
// Cada pessoa só vê os pedidos em que participa (RLS); a escrita passa pelas funções do banco.
import { mensagemDeFalha } from './falhas';
import type { Pessoa, PessoaComProgresso } from './social';
import { supabase } from './supabase';

export class ErroAmizade extends Error {}

const NAO_CONCLUIU = 'Não foi possível concluir.';

/** Relação do usuário logado com outra pessoa. */
export type Relacao =
  | { tipo: 'nenhuma' }
  | { tipo: 'amigos' }
  /** Eu pedi; esperando a outra pessoa. */
  | { tipo: 'enviado'; pedidoId: string }
  /** A outra pessoa pediu; esperando eu responder. */
  | { tipo: 'recebido'; pedidoId: string };

export const SEM_RELACAO: Relacao = { tipo: 'nenhuma' };

interface PerfilEmbutido {
  id: string;
  username: string | null;
  aparencia: string;
  progress?: { pontos_totais: number } | { pontos_totais: number }[] | null;
}

interface LinhaAmizade {
  id: string;
  solicitante_id: string;
  destinatario_id: string;
  status: 'pendente' | 'aceita' | 'recusada';
  criada_em: string;
  respondida_em: string | null;
  resposta_vista: boolean;
  solicitante?: PerfilEmbutido | PerfilEmbutido[] | null;
  destinatario?: PerfilEmbutido | PerfilEmbutido[] | null;
}

function um<T>(valor: T | T[] | null | undefined): T | null {
  if (Array.isArray(valor)) return valor[0] ?? null;
  return valor ?? null;
}

function paraPessoa(perfil: PerfilEmbutido | null): Pessoa | null {
  if (!perfil?.username) return null;
  return { id: perfil.id, username: perfil.username, aparencia: perfil.aparencia };
}

/** Converte o código de erro do banco em uma mensagem para a pessoa. */
function erroDe(error: { code?: string; message?: string } | null): never {
  if (error?.code === '23505') {
    throw new ErroAmizade(
      error.message?.includes('amigos') ? 'Vocês já são amigos.' : 'Você já enviou um pedido para essa pessoa.',
    );
  }
  if (error?.code === '22023') throw new ErroAmizade('Esse pedido não está mais disponível.');
  // Limite de pedidos por dia (migration 0015).
  if (error?.code === 'P0001') throw new ErroAmizade('Você já enviou muitos pedidos hoje. Tente de novo amanhã.');
  throw new ErroAmizade(mensagemDeFalha(NAO_CONCLUIU, error));
}

const PERFIL = 'id, username, aparencia';
const PERFIL_COM_PONTOS = 'id, username, aparencia, progress(pontos_totais)';

/** Amigos do usuário logado, com os pontos de cada um (visíveis entre amigos). */
export async function listarAmigos(meuId: string): Promise<PessoaComProgresso[]> {
  const { data, error } = await supabase
    .from('amizades')
    .select(
      `id, solicitante_id, destinatario_id, status, criada_em, respondida_em, resposta_vista,
       solicitante:profiles!amizades_solicitante_id_fkey(${PERFIL_COM_PONTOS}),
       destinatario:profiles!amizades_destinatario_id_fkey(${PERFIL_COM_PONTOS})`,
    )
    .eq('status', 'aceita');
  if (error) throw new ErroAmizade(mensagemDeFalha('Não foi possível carregar seus amigos.', error));

  const amigos: PessoaComProgresso[] = [];
  for (const linha of (data ?? []) as unknown as LinhaAmizade[]) {
    const outro = um(linha.solicitante_id === meuId ? linha.destinatario : linha.solicitante);
    const pessoa = paraPessoa(outro);
    if (!pessoa || !outro) continue;
    amigos.push({ ...pessoa, pontosTotais: um(outro.progress)?.pontos_totais ?? 0 });
  }
  return amigos;
}

/** Relação do usuário logado com cada pessoa com quem há amizade ou pedido pendente. */
export async function buscarRelacoes(meuId: string): Promise<Map<string, Relacao>> {
  const { data, error } = await supabase
    .from('amizades')
    .select('id, solicitante_id, destinatario_id, status')
    .in('status', ['pendente', 'aceita']);
  if (error) throw new ErroAmizade(mensagemDeFalha(NAO_CONCLUIU, error));

  const relacoes = new Map<string, Relacao>();
  for (const linha of (data ?? []) as LinhaAmizade[]) {
    const euPedi = linha.solicitante_id === meuId;
    const outroId = euPedi ? linha.destinatario_id : linha.solicitante_id;
    if (linha.status === 'aceita') relacoes.set(outroId, { tipo: 'amigos' });
    else relacoes.set(outroId, euPedi ? { tipo: 'enviado', pedidoId: linha.id } : { tipo: 'recebido', pedidoId: linha.id });
  }
  return relacoes;
}

export interface PedidoRecebido {
  pedidoId: string;
  pessoa: Pessoa;
  criadoEm: string;
}

export interface RespostaDePedido {
  pedidoId: string;
  pessoa: Pessoa;
  aceito: boolean;
  respondidoEm: string;
  /** false: resposta nova (conta no número do sino). */
  vista: boolean;
}

/** Dias em que as respostas continuam na tela de notificações. */
const DIAS_DAS_RESPOSTAS = 30;

/** Pedidos recebidos esperando resposta e respostas aos pedidos enviados (últimos 30 dias). */
export async function listarNotificacoes(meuId: string): Promise<{
  recebidos: PedidoRecebido[];
  respostas: RespostaDePedido[];
}> {
  const desde = new Date(Date.now() - DIAS_DAS_RESPOSTAS * 24 * 60 * 60 * 1000).toISOString();
  const [recebidos, respostas] = await Promise.all([
    supabase
      .from('amizades')
      .select(`id, criada_em, solicitante:profiles!amizades_solicitante_id_fkey(${PERFIL})`)
      .eq('destinatario_id', meuId)
      .eq('status', 'pendente')
      .order('criada_em', { ascending: false }),
    supabase
      .from('amizades')
      .select(
        `id, status, respondida_em, resposta_vista, destinatario:profiles!amizades_destinatario_id_fkey(${PERFIL})`,
      )
      .eq('solicitante_id', meuId)
      .neq('status', 'pendente')
      .gte('respondida_em', desde)
      .order('respondida_em', { ascending: false }),
  ]);
  const erro = recebidos.error ?? respostas.error;
  if (erro) throw new ErroAmizade(mensagemDeFalha(NAO_CONCLUIU, erro));

  return {
    recebidos: ((recebidos.data ?? []) as unknown as LinhaAmizade[]).flatMap((l) => {
      const pessoa = paraPessoa(um(l.solicitante));
      return pessoa ? [{ pedidoId: l.id, pessoa, criadoEm: l.criada_em }] : [];
    }),
    respostas: ((respostas.data ?? []) as unknown as LinhaAmizade[]).flatMap((l) => {
      const pessoa = paraPessoa(um(l.destinatario));
      return pessoa
        ? [
            {
              pedidoId: l.id,
              pessoa,
              aceito: l.status === 'aceita',
              respondidoEm: l.respondida_em ?? l.criada_em,
              vista: l.resposta_vista,
            },
          ]
        : [];
    }),
  };
}

/** Envia um pedido. Devolve 'aceita' se a outra pessoa já tinha pedido (viram amigos na hora). */
export async function pedirAmizade(outroId: string): Promise<'pendente' | 'aceita'> {
  const { data, error } = await supabase.rpc('pedir_amizade', { p_destinatario: outroId });
  if (error) erroDe(error);
  return data === 'aceita' ? 'aceita' : 'pendente';
}

export async function responderAmizade(pedidoId: string, aceitar: boolean): Promise<void> {
  const { error } = await supabase.rpc('responder_amizade', { p_pedido: pedidoId, p_aceitar: aceitar });
  if (error) erroDe(error);
}

export async function cancelarPedido(pedidoId: string): Promise<void> {
  const { error } = await supabase.rpc('cancelar_pedido_amizade', { p_pedido: pedidoId });
  if (error) erroDe(error);
}

export async function desfazerAmizade(amigoId: string): Promise<void> {
  const { error } = await supabase.rpc('desfazer_amizade', { p_amigo: amigoId });
  if (error) erroDe(error);
}

/** Marca como vistas as respostas aos pedidos enviados. Nunca lança. */
export async function marcarRespostasVistas(): Promise<void> {
  try {
    await supabase.rpc('marcar_respostas_vistas');
  } catch {
    // Sem conexão: continuam contando no sino até a próxima vez.
  }
}

/** Número do sino. null se não conseguiu buscar. */
export async function contarNotificacoes(): Promise<number | null> {
  try {
    const { data, error } = await supabase.rpc('contar_notificacoes_amizade');
    if (error) return null;
    return typeof data === 'number' ? data : 0;
  } catch {
    return null;
  }
}

/** Quantos amigos o usuário logado tem. */
export async function contarAmigos(): Promise<number> {
  const { count, error } = await supabase
    .from('amizades')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'aceita');
  if (error) throw new ErroAmizade(mensagemDeFalha(NAO_CONCLUIU, error));
  return count ?? 0;
}

// Pontos de Foco de amigos: quem está focando dá +1 ponto para um amigo que também está focando.
// Quem recebe só ganha o ponto se concluir o foco (o servidor soma em registrar_sessao).
// Ver Documentacao/banquisa-do-foco.md e supabase/migrations/0013_pontos_de_amigos.sql.
import { mensagemDeFalha } from './falhas';
import { supabase } from './supabase';

export class ErroPonto extends Error {}

const NAO_ENVIOU = 'Não deu para enviar o ponto.';

/** 'repetido': você já tinha dado ponto nesta sessão de foco do amigo. */
export type ResultadoPonto = 'enviado' | 'repetido';

/** Dá +1 Ponto de Foco para um amigo que está focando agora. Lança ErroPonto se falhar. */
export async function enviarPonto(destinatarioId: string): Promise<ResultadoPonto> {
  let resposta: Awaited<ReturnType<typeof chamar>>;
  try {
    resposta = await chamar(destinatarioId);
  } catch (erro) {
    throw new ErroPonto(mensagemDeFalha(NAO_ENVIOU, erro));
  }
  const { data, error } = resposta;
  if (error) {
    if (error.code === '22023') throw new ErroPonto('Esse foco já acabou.');
    if (error.code === '42501') throw new ErroPonto('Só dá para enviar pontos para amigos.');
    if (error.code === 'P0001') throw new ErroPonto('Você precisa estar focando para enviar pontos.');
    if (error.code === 'P0002') throw new ErroPonto('Seu amigo precisa atualizar o app para receber pontos.');
    throw new ErroPonto(mensagemDeFalha(NAO_ENVIOU, error));
  }
  return data === 'repetido' ? 'repetido' : 'enviado';
}

function chamar(destinatarioId: string) {
  return supabase.rpc('enviar_ponto', { p_destinatario: destinatarioId });
}

export interface PontoRecebido {
  id: string;
  /** @ de quem deu. */
  username: string;
  /** Aparência do Foque de quem deu (a "foto" do perfil). */
  aparencia: string | null;
}

/**
 * Pontos novos recebidos no foco atual (e já os marca como vistos).
 * Nunca lança: sem conexão, devolve lista vazia e eles chegam na próxima busca.
 */
export async function receberPontos(): Promise<PontoRecebido[]> {
  try {
    const { data, error } = await supabase.rpc('receber_pontos');
    if (error) return [];
    return ((data ?? []) as { id: string; username: string | null; aparencia: string | null }[])
      .filter((linha): linha is { id: string; username: string; aparencia: string | null } => !!linha.username)
      .map((linha) => ({ id: linha.id, username: linha.username, aparencia: linha.aparencia }));
  } catch {
    return [];
  }
}

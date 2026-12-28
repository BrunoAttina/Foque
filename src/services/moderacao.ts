// Bloquear e denunciar pessoas (migration 0016). Ver Documentacao/moderacao.md.
import type { MotivoDenuncia } from '../domain/denuncia';
import { mensagemDeFalha } from './falhas';
import type { Pessoa } from './social';
import { supabase } from './supabase';

/** @ null: o @ foi removido e a pessoa ainda não escolheu outro. */
export interface PessoaBloqueada extends Omit<Pessoa, 'username'> {
  username: string | null;
}

export class ErroModeracao extends Error {}

function falhou(error: { code?: string } | null): void {
  if (!error) return;
  if (error.code === 'P0001') throw new ErroModeracao('Você já fez muitas denúncias hoje. Tente de novo amanhã.');
  if (error.code === '22023') throw new ErroModeracao('Essa conta não está mais disponível.');
  throw new ErroModeracao(mensagemDeFalha('Não foi possível concluir.', error));
}

/** Bloqueia: a amizade acaba e um deixa de ver o outro. A pessoa não é avisada. */
export async function bloquearPessoa(id: string): Promise<void> {
  const { error } = await supabase.rpc('bloquear_pessoa', { p_id: id });
  falhou(error);
}

export async function desbloquearPessoa(id: string): Promise<void> {
  const { error } = await supabase.rpc('desbloquear_pessoa', { p_id: id });
  falhou(error);
}

/** Pessoas que você bloqueou, da mais recente para a mais antiga. */
export async function listarBloqueados(): Promise<PessoaBloqueada[]> {
  const { data, error } = await supabase.rpc('meus_bloqueios');
  falhou(error);
  return (data ?? []) as PessoaBloqueada[];
}

/** Envia a denúncia para o responsável pelo app. A pessoa denunciada não é avisada. */
export async function denunciar(id: string, motivo: MotivoDenuncia, detalhe: string): Promise<void> {
  const { error } = await supabase.rpc('denunciar', { p_id: id, p_motivo: motivo, p_detalhe: detalhe.trim() || null });
  falhou(error);
}

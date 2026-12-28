// Regras de validação de tarefas. Funções puras.

export const NOME_MAXIMO = 60;

/** Duração de um foco, em minutos: de 5 em 5 (restrição tasks_duracao_permitida, migration 0017). */
export const TEMPO_MINIMO = 5;
export const TEMPO_MAXIMO = 120;
export const PASSO_TEMPO = 5;
/** Curto de propósito: o primeiro foco de quem aceita o padrão precisa ser fácil de concluir. */
export const TEMPO_PADRAO = 10;

/** O tipo sai da duração; a pessoa escolhe só o tempo. As mesmas faixas estão na função tipo_do_foco (0017). */
export type TipoFoco = 'curto' | 'medio' | 'longo';

export const TIPOS_DE_FOCO: { id: TipoFoco; nome: string; plural: string; faixa: string; tempos: readonly number[] }[] = [
  { id: 'curto', nome: 'Curto', plural: 'curtos', faixa: '5 a 14 min', tempos: [5, 10] },
  { id: 'medio', nome: 'Médio', plural: 'médios', faixa: '15 a 44 min', tempos: [15, 30] },
  { id: 'longo', nome: 'Longo', plural: 'longos', faixa: '45 min ou mais', tempos: [45, 60] },
];

export function tipoDoFoco(minutos: number) {
  const id: TipoFoco = minutos >= 45 ? 'longo' : minutos >= 15 ? 'medio' : 'curto';
  return TIPOS_DE_FOCO.find((t) => t.id === id) ?? TIPOS_DE_FOCO[0];
}

/** Próximo tempo do botão + ou −, sem sair dos limites. */
export function ajustarTempo(minutos: number, direcao: 1 | -1): number {
  return Math.min(TEMPO_MAXIMO, Math.max(TEMPO_MINIMO, minutos + direcao * PASSO_TEMPO));
}

/** Missões sugeridas para quem ainda não tem tarefas. */
export const MISSOES_SUGERIDAS = ['Ler um livro', 'Codar', 'Estudar', 'Foco profundo'] as const;

const EMOJIS: [RegExp, string][] = [
  [/\b(ler|leitura|livro)/i, '📖'],
  [/\b(cod|program|dev)/i, '💻'],
  [/\b(estud|prova|aula|curso)/i, '✍️'],
  [/\b(trabalh|reuni|projeto)/i, '💼'],
  [/\b(exerc|trein|academia|corr)/i, '🏋️'],
  [/\b(medit|respir)/i, '🧘'],
  [/\b(escrev|redaç)/i, '📝'],
  [/\b(música|musica|instrumento|violão|piano)/i, '🎸'],
  [/\b(limp|arrum|casa)/i, '🧹'],
];

/** Emoji da missão pelo nome. Padrão: 🎯. */
export function emojiDaTarefa(nome: string): string {
  return EMOJIS.find(([regra]) => regra.test(nome))?.[1] ?? '🎯';
}

export type ResultadoValidacao =
  | { ok: true; nome: string; duracaoMinutos: number }
  | { ok: false; erro: string };

export function validarTarefa(nomeTexto: string, duracaoMinutos: number): ResultadoValidacao {
  const nome = nomeTexto.trim();
  if (!nome) return { ok: false, erro: 'Dê um nome para o foco.' };
  if (nome.length > NOME_MAXIMO) {
    return { ok: false, erro: `O nome pode ter até ${NOME_MAXIMO} caracteres.` };
  }

  if (duracaoMinutos < TEMPO_MINIMO || duracaoMinutos > TEMPO_MAXIMO || duracaoMinutos % PASSO_TEMPO !== 0) {
    return { ok: false, erro: `Escolha um tempo de ${TEMPO_MINIMO} a ${TEMPO_MAXIMO} minutos.` };
  }

  return { ok: true, nome, duracaoMinutos };
}

/** Dia no calendário do aparelho, como "AAAA-MM-DD". */
export function diaLocal(agora: number): string {
  const d = new Date(agora);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** O foco diário já foi concluído hoje? Focos de uma vez nunca ficam "feitos": são apagados. */
export function feitaHoje(
  tarefa: { repeteDiariamente: boolean; concluidaEm: string | null },
  agora: number,
): boolean {
  return tarefa.repeteDiariamente && tarefa.concluidaEm === diaLocal(agora);
}

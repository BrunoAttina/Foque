/** Motivos aceitos pela função denunciar do banco (migration 0016). */
export type MotivoDenuncia = 'username' | 'foco' | 'assedio' | 'falsa' | 'menor' | 'outro';

export const MOTIVOS_DENUNCIA: { id: MotivoDenuncia; texto: string }[] = [
  { id: 'username', texto: 'O @ é ofensivo' },
  { id: 'foco', texto: 'Um nome de foco é ofensivo' },
  { id: 'assedio', texto: 'Está me incomodando' },
  { id: 'falsa', texto: 'Finge ser outra pessoa' },
  { id: 'menor', texto: 'Tem menos de 13 anos' },
  { id: 'outro', texto: 'Outro motivo' },
];

/** Limite do texto livre, igual ao do banco. */
export const DETALHE_MAXIMO = 500;

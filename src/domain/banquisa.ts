// Banquisa do Foco: a cena com a sua foca e as dos amigos focando agora. Funções puras.
// Ver Documentacao/banquisa-do-foco.md. As imagens ficam em src/components/banquisa/imagensBanquisa.ts.
import { APARENCIA_PADRAO, type AparenciaId, ehAparencia } from './aparencias';

// ---------------------------------------------------------------------------
// Arte (arte-foque/banquisa/LEIA-ME.txt)
// ---------------------------------------------------------------------------

/** Lado das imagens das focas, em pixels da arte. */
export const LADO_FOCA = 256;
/** Ponto de apoio (onde a barriga toca o gelo) dentro da imagem da foca. */
export const APOIO = { x: 128, y: 224 } as const;
/** Tamanho da imagem da banquisa; as posições dos cantinhos estão nessa escala. */
export const TAMANHO_CENARIO = { largura: 1200, altura: 800 } as const;
/** Lado do ladrilho da água (repete sem emenda). */
export const LADO_AGUA = 512;

/**
 * Parte do cenário que aparece na tela. Corta o céu vazio de cima e um pouco das laterais,
 * para as focas ficarem maiores no celular.
 */
export const JANELA = { x: 90, y: 70, largura: 1040, altura: 700 } as const;

export interface Cantinho {
  x: number;
  y: number;
  /** Escala pela perspectiva: as do fundo são menores que 1. */
  escala: number;
}

/** Os 13 cantinhos da banquisa (cenario/cantinhos.json). O 0, no centro, é o da sua foca. */
export const CANTINHOS: readonly Cantinho[] = [
  { x: 600, y: 439, escala: 1.006 },
  { x: 869, y: 474, escala: 1.029 },
  { x: 833, y: 559, escala: 1.086 },
  { x: 678, y: 587, escala: 1.104 },
  { x: 513, y: 610, escala: 1.119 },
  { x: 395, y: 544, escala: 1.076 },
  { x: 298, y: 480, escala: 1.033 },
  { x: 344, y: 401, escala: 0.981 },
  { x: 400, y: 330, escala: 0.934 },
  { x: 535, y: 310, escala: 0.921 },
  { x: 671, y: 295, escala: 0.911 },
  { x: 780, y: 342, escala: 0.942 },
  { x: 886, y: 395, escala: 0.977 },
];

/** O cantinho da sua foca. */
export const CANTINHO_DO_USUARIO = 0;
/** Máximo de focas de amigos na cena; as outras viram o aviso "+N focando". */
export const MAXIMO_DE_AMIGOS = 12;
/**
 * Ordem em que os amigos ocupam os cantinhos: alternando os lados e misturando frente e fundo,
 * para a cena ficar equilibrada com poucas focas.
 */
export const ORDEM_DOS_CANTINHOS = [1, 6, 11, 8, 2, 5, 12, 7, 3, 4, 10, 9] as const;

/** Pedrinhas de gelo e flocos fixos na banquisa (posições do cenário). */
export const PEDRINHAS = [
  { x: 150, y: 455, n: 1 },
  { x: 1030, y: 510, n: 2 },
  { x: 905, y: 280, n: 3 },
  { x: 270, y: 340, n: 2 },
] as const;
export const FLOCOS = [
  { x: 330, y: 330 },
  { x: 880, y: 655 },
  { x: 210, y: 520 },
  { x: 1000, y: 420 },
] as const;
/** Onde o peixinho pula, na água em frente ao gelo (o apoio da imagem é a superfície). */
export const PONTO_DO_PEIXE = { x: 1080, y: 735 } as const;

// ---------------------------------------------------------------------------
// Animações
// ---------------------------------------------------------------------------

export type AnimacaoFocando =
  | 'focando-lendo'
  | 'focando-digitando'
  | 'focando-escrevendo'
  | 'focando-exercitando'
  | 'focando-meditando'
  | 'focando-generico';

export type AnimacaoFoca =
  | 'parada'
  | 'andando'
  | AnimacaoFocando
  | 'comemorando'
  | 'deslizando'
  | 'caindo-na-agua';

/** Duração de uma volta de cada animação, em ms (a arte é feita a 12 quadros por segundo). */
export const DURACAO_ANIMACAO: Record<AnimacaoFoca, number> = {
  parada: 2000,
  andando: 1000,
  'focando-lendo': 2000,
  'focando-digitando': 2000,
  'focando-escrevendo': 2000,
  'focando-exercitando': 2000,
  'focando-meditando': 2000,
  'focando-generico': 2000,
  comemorando: 1500,
  deslizando: 1000,
  'caindo-na-agua': 1250,
};

/** Duração do pulo do peixinho (toca uma vez; o último quadro é vazio). */
export const DURACAO_PEIXE = 1000;

// Mesmas palavras de emojiDaTarefa (src/domain/tarefas.ts), na mesma ordem de prioridade.
const CATEGORIAS: [RegExp, AnimacaoFocando][] = [
  [/\b(ler|leitura|livro)/i, 'focando-lendo'],
  [/\b(cod|program|dev)/i, 'focando-digitando'],
  [/\b(estud|prova|aula|curso)/i, 'focando-escrevendo'],
  [/\b(exerc|trein|academia|corr)/i, 'focando-exercitando'],
  [/\b(medit|respir)/i, 'focando-meditando'],
  [/\b(escrev|redaç)/i, 'focando-escrevendo'],
];

/** Animação de foco pelo nome da tarefa: lendo, digitando, escrevendo, exercitando, meditando ou genérico. */
export function animacaoDaTarefa(nome: string): AnimacaoFocando {
  return CATEGORIAS.find(([regra]) => regra.test(nome))?.[1] ?? 'focando-generico';
}

/** Aparência que existe na arte da banquisa; qualquer outra vira a Clássica. */
export function aparenciaDaCena(aparencia: string): AparenciaId {
  return ehAparencia(aparencia) ? aparencia : APARENCIA_PADRAO;
}

// ---------------------------------------------------------------------------
// Quem está na cena
// ---------------------------------------------------------------------------

/** O que a cena precisa de um amigo focando (vem de listarFocandoAgora). */
export interface FocoDeAmigo {
  userId: string;
  username: string;
  aparencia: string;
  tarefa: string;
  inicio: number;
  fimPrevisto: number;
}

export type MotivoSaida = 'concluiu' | 'desistiu';

export interface FocaDaCena extends FocoDeAmigo {
  cantinho: number;
  /** Quando chegou deslizando; null se já estava na cena quando ela abriu. */
  chegouEm: number | null;
  /** Saindo da cena: comemorando (concluiu) ou caindo na água (desistiu). */
  saida: { motivo: MotivoSaida; em: number } | null;
}

export interface EstadoCena {
  /** A primeira busca já voltou? Antes dela, só a sua foca aparece. */
  carregada: boolean;
  focas: FocaDaCena[];
  /** Amigos focando que não couberam na cena (o "+N focando"). */
  foraDaCena: number;
}

export const CENA_VAZIA: EstadoCena = { carregada: false, focas: [], foraDaCena: 0 };

/** Tempo da chegada deslizando de barriga. */
export const DURACAO_ENTRADA = 1600;
/** Quanto tempo cada saída fica na tela antes de a foca sumir. */
export const DURACAO_SAIDA: Record<MotivoSaida, number> = {
  concluiu: 3 * DURACAO_ANIMACAO.comemorando,
  desistiu: DURACAO_ANIMACAO['caindo-na-agua'],
};
/**
 * Folga para decidir se um amigo que sumiu da lista concluiu: o relógio do celular
 * e o do servidor podem diferir alguns segundos.
 */
const FOLGA_CONCLUSAO = 5000;

function semSaidaVencida(focas: FocaDaCena[], agora: number): FocaDaCena[] {
  return focas.filter((f) => !f.saida || agora - f.saida.em < DURACAO_SAIDA[f.saida.motivo]);
}

/** Marca como "concluiu" quem chegou ao fim previsto no relógio do aparelho. */
function marcarConcluidos(focas: FocaDaCena[], agora: number): FocaDaCena[] {
  return focas.map((f) =>
    !f.saida && f.fimPrevisto <= agora ? { ...f, saida: { motivo: 'concluiu', em: agora } } : f,
  );
}

/**
 * Avança a cena no tempo, sem buscar nada: quem terminou o foco comemora,
 * e quem já acabou de sair some.
 */
export function avancarCena(estado: EstadoCena, agora: number): EstadoCena {
  const focas = semSaidaVencida(marcarConcluidos(estado.focas, agora), agora);
  const mudou =
    focas.length !== estado.focas.length || focas.some((f, i) => f !== estado.focas[i]);
  return mudou ? { ...estado, focas } : estado;
}

/**
 * Junta a cena atual com a lista nova de amigos focando (ordenada por quem termina primeiro).
 * - Quem continua mantém o cantinho (e, se começou outro foco, atualiza a tarefa).
 * - Quem sumiu da lista sai: comemorando se chegou ao fim previsto, caindo na água se não.
 * - Quem chegou ocupa um cantinho livre, deslizando (na primeira busca, já aparece no lugar).
 * - Quem não cabe nos 12 cantinhos entra no "+N focando" e espera um cantinho vagar.
 */
export function atualizarCena(estado: EstadoCena, lista: readonly FocoDeAmigo[], agora: number): EstadoCena {
  const naLista = new Map(lista.map((f) => [f.userId, f]));

  let focas = estado.focas.map((f): FocaDaCena => {
    const novo = naLista.get(f.userId);
    if (f.saida) return f;
    if (novo) return { ...f, ...novo };
    const motivo: MotivoSaida = f.fimPrevisto <= agora + FOLGA_CONCLUSAO ? 'concluiu' : 'desistiu';
    return { ...f, saida: { motivo, em: agora } };
  });
  focas = semSaidaVencida(marcarConcluidos(focas, agora), agora);

  // Quem está saindo e voltou a focar (novo foco) entra de novo quando a saída terminar.
  const presentes = new Set(focas.map((f) => f.userId));
  const ocupados = new Set(focas.map((f) => f.cantinho));
  const livres = ORDEM_DOS_CANTINHOS.filter((c) => !ocupados.has(c));

  let foraDaCena = 0;
  for (const amigo of lista) {
    if (presentes.has(amigo.userId) || amigo.fimPrevisto <= agora) continue;
    const cantinho = livres.shift();
    if (cantinho === undefined) {
      foraDaCena++;
      continue;
    }
    focas.push({ ...amigo, cantinho, chegouEm: estado.carregada ? agora : null, saida: null });
  }

  return { carregada: true, focas, foraDaCena };
}

/** Animação de uma foca de amigo neste instante (sem contar os passinhos à toa). */
export function animacaoDaFoca(foca: FocaDaCena, agora: number): AnimacaoFoca {
  if (foca.saida) return foca.saida.motivo === 'concluiu' ? 'comemorando' : 'caindo-na-agua';
  if (foca.chegouEm !== null && agora - foca.chegouEm < DURACAO_ENTRADA) return 'deslizando';
  return animacaoDaTarefa(foca.tarefa);
}

// ---------------------------------------------------------------------------
// Posições na tela
// ---------------------------------------------------------------------------

/** Escala (pontos de tela por pixel da arte) para a janela caber na largura e na altura dadas. */
export function escalaDaCena(largura: number, alturaMaxima: number): number {
  if (largura <= 0 || alturaMaxima <= 0) return 0;
  return Math.min(largura / JANELA.largura, alturaMaxima / JANELA.altura);
}

/** Retângulo da imagem de uma foca na tela, a partir do ponto de apoio no cenário. */
export function caixaDaFoca(apoio: { x: number; y: number }, escalaFoca: number, escalaTela: number) {
  const lado = LADO_FOCA * escalaFoca * escalaTela;
  return {
    left: (apoio.x - APOIO.x * escalaFoca - JANELA.x) * escalaTela,
    top: (apoio.y - APOIO.y * escalaFoca - JANELA.y) * escalaTela,
    lado,
  };
}

/** Ponto do cenário na tela. */
export function pontoNaTela(ponto: { x: number; y: number }, escalaTela: number) {
  return { x: (ponto.x - JANELA.x) * escalaTela, y: (ponto.y - JANELA.y) * escalaTela };
}

/**
 * A arte olha para a esquerda. Quem está à esquerda do centro é espelhado,
 * para todas as focas ficarem viradas para o meio da banquisa.
 */
export function olhaParaDireita(cantinho: number): boolean {
  return CANTINHOS[cantinho].x < CANTINHOS[CANTINHO_DO_USUARIO].x;
}

/**
 * De onde a foca vem deslizando: de fora do gelo, na direção que sai do centro da banquisa
 * passando pelo cantinho dela.
 */
export function origemDaEntrada(cantinho: number, distancia = 320) {
  const alvo = CANTINHOS[cantinho];
  const centro = CANTINHOS[CANTINHO_DO_USUARIO];
  const dx = alvo.x - centro.x;
  const dy = (alvo.y - centro.y) * 1.6; // o gelo é "achatado" pela câmera
  const tamanho = Math.hypot(dx, dy) || 1;
  return { x: alvo.x + (dx / tamanho) * distancia, y: alvo.y + (dy / tamanho) * distancia * 0.6 };
}

// ---------------------------------------------------------------------------
// Textos
// ---------------------------------------------------------------------------

/** "faltam 12 min", "falta 1 min" ou "falta menos de 1 min". */
export function textoFaltamMinutos(restanteMs: number): string {
  const minutos = Math.ceil(Math.max(0, restanteMs) / 60000);
  if (restanteMs < 60000) return 'falta menos de 1 min';
  return minutos === 1 ? 'falta 1 min' : `faltam ${minutos} min`;
}

/** "+3 focando". */
export function textoForaDaCena(quantidade: number): string {
  return `+${quantidade} focando`;
}

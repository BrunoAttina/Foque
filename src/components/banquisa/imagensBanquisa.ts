import type { ImageSource } from 'expo-image';

import type { AparenciaId } from '../../domain/aparencias';
import type { AnimacaoFoca } from '../../domain/banquisa';

// Arte da Banquisa do Foco (arte-foque/banquisa): WebP animado 256×256, apoio em (128, 224).
// O require precisa ser estático para o Metro empacotar cada arquivo.
export const FOCAS_DA_BANQUISA: Record<AparenciaId, Record<AnimacaoFoca, ImageSource>> = {
  padrao: {
    parada: require('../../../assets/banquisa/focas/padrao/parada.webp'),
    andando: require('../../../assets/banquisa/focas/padrao/andando.webp'),
    'focando-lendo': require('../../../assets/banquisa/focas/padrao/focando-lendo.webp'),
    'focando-digitando': require('../../../assets/banquisa/focas/padrao/focando-digitando.webp'),
    'focando-escrevendo': require('../../../assets/banquisa/focas/padrao/focando-escrevendo.webp'),
    'focando-exercitando': require('../../../assets/banquisa/focas/padrao/focando-exercitando.webp'),
    'focando-meditando': require('../../../assets/banquisa/focas/padrao/focando-meditando.webp'),
    'focando-generico': require('../../../assets/banquisa/focas/padrao/focando-generico.webp'),
    comemorando: require('../../../assets/banquisa/focas/padrao/comemorando.webp'),
    deslizando: require('../../../assets/banquisa/focas/padrao/deslizando.webp'),
    'caindo-na-agua': require('../../../assets/banquisa/focas/padrao/caindo-na-agua.webp'),
  },
  bebe: {
    parada: require('../../../assets/banquisa/focas/bebe/parada.webp'),
    andando: require('../../../assets/banquisa/focas/bebe/andando.webp'),
    'focando-lendo': require('../../../assets/banquisa/focas/bebe/focando-lendo.webp'),
    'focando-digitando': require('../../../assets/banquisa/focas/bebe/focando-digitando.webp'),
    'focando-escrevendo': require('../../../assets/banquisa/focas/bebe/focando-escrevendo.webp'),
    'focando-exercitando': require('../../../assets/banquisa/focas/bebe/focando-exercitando.webp'),
    'focando-meditando': require('../../../assets/banquisa/focas/bebe/focando-meditando.webp'),
    'focando-generico': require('../../../assets/banquisa/focas/bebe/focando-generico.webp'),
    comemorando: require('../../../assets/banquisa/focas/bebe/comemorando.webp'),
    deslizando: require('../../../assets/banquisa/focas/bebe/deslizando.webp'),
    'caindo-na-agua': require('../../../assets/banquisa/focas/bebe/caindo-na-agua.webp'),
  },
  careca: {
    parada: require('../../../assets/banquisa/focas/careca/parada.webp'),
    andando: require('../../../assets/banquisa/focas/careca/andando.webp'),
    'focando-lendo': require('../../../assets/banquisa/focas/careca/focando-lendo.webp'),
    'focando-digitando': require('../../../assets/banquisa/focas/careca/focando-digitando.webp'),
    'focando-escrevendo': require('../../../assets/banquisa/focas/careca/focando-escrevendo.webp'),
    'focando-exercitando': require('../../../assets/banquisa/focas/careca/focando-exercitando.webp'),
    'focando-meditando': require('../../../assets/banquisa/focas/careca/focando-meditando.webp'),
    'focando-generico': require('../../../assets/banquisa/focas/careca/focando-generico.webp'),
    comemorando: require('../../../assets/banquisa/focas/careca/comemorando.webp'),
    deslizando: require('../../../assets/banquisa/focas/careca/deslizando.webp'),
    'caindo-na-agua': require('../../../assets/banquisa/focas/careca/caindo-na-agua.webp'),
  },
  ninja: {
    parada: require('../../../assets/banquisa/focas/ninja/parada.webp'),
    andando: require('../../../assets/banquisa/focas/ninja/andando.webp'),
    'focando-lendo': require('../../../assets/banquisa/focas/ninja/focando-lendo.webp'),
    'focando-digitando': require('../../../assets/banquisa/focas/ninja/focando-digitando.webp'),
    'focando-escrevendo': require('../../../assets/banquisa/focas/ninja/focando-escrevendo.webp'),
    'focando-exercitando': require('../../../assets/banquisa/focas/ninja/focando-exercitando.webp'),
    'focando-meditando': require('../../../assets/banquisa/focas/ninja/focando-meditando.webp'),
    'focando-generico': require('../../../assets/banquisa/focas/ninja/focando-generico.webp'),
    comemorando: require('../../../assets/banquisa/focas/ninja/comemorando.webp'),
    deslizando: require('../../../assets/banquisa/focas/ninja/deslizando.webp'),
    'caindo-na-agua': require('../../../assets/banquisa/focas/ninja/caindo-na-agua.webp'),
  },
  princesa: {
    parada: require('../../../assets/banquisa/focas/princesa/parada.webp'),
    andando: require('../../../assets/banquisa/focas/princesa/andando.webp'),
    'focando-lendo': require('../../../assets/banquisa/focas/princesa/focando-lendo.webp'),
    'focando-digitando': require('../../../assets/banquisa/focas/princesa/focando-digitando.webp'),
    'focando-escrevendo': require('../../../assets/banquisa/focas/princesa/focando-escrevendo.webp'),
    'focando-exercitando': require('../../../assets/banquisa/focas/princesa/focando-exercitando.webp'),
    'focando-meditando': require('../../../assets/banquisa/focas/princesa/focando-meditando.webp'),
    'focando-generico': require('../../../assets/banquisa/focas/princesa/focando-generico.webp'),
    comemorando: require('../../../assets/banquisa/focas/princesa/comemorando.webp'),
    deslizando: require('../../../assets/banquisa/focas/princesa/deslizando.webp'),
    'caindo-na-agua': require('../../../assets/banquisa/focas/princesa/caindo-na-agua.webp'),
  },
};

export const CENARIO_DA_BANQUISA = {
  banquisa: require('../../../assets/banquisa/cenario/banquisa.png') as ImageSource,
  agua: require('../../../assets/banquisa/cenario/agua.webp') as ImageSource,
  peixePulando: require('../../../assets/banquisa/cenario/peixe-pulando.webp') as ImageSource,
  peixeReacao: require('../../../assets/banquisa/cenario/peixe-reacao.png') as ImageSource,
  floco: require('../../../assets/banquisa/cenario/enfeites/floco.png') as ImageSource,
  pedrinhas: {
    1: require('../../../assets/banquisa/cenario/enfeites/pedrinha-1.png') as ImageSource,
    2: require('../../../assets/banquisa/cenario/enfeites/pedrinha-2.png') as ImageSource,
    3: require('../../../assets/banquisa/cenario/enfeites/pedrinha-3.png') as ImageSource,
  },
};

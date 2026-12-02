import { Image } from 'expo-image';
import { memo, useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import type { AparenciaId } from '../../domain/aparencias';
import {
  APOIO,
  type AnimacaoFoca,
  caixaDaFoca,
  DURACAO_ANIMACAO,
  DURACAO_ENTRADA,
  DURACAO_SAIDA,
  type MotivoSaida,
} from '../../domain/banquisa';
import { CENARIO_DA_BANQUISA, FOCAS_DA_BANQUISA } from './imagensBanquisa';

/** Distância de cada passinho à toa, em pixels da arte. */
const PASSO = 30;
/** Intervalo entre os passinhos (sorteado entre os dois), em ms. */
const PASSEIO_MIN = 14_000;
const PASSEIO_MAX = 32_000;
/** Duração da saída comemorando antes de sumir aos poucos. */
const SUMIR_EM = DURACAO_SAIDA.concluiu - 400;

export interface FocaNaCenaProps {
  /** userId do amigo, ou "eu". Volta nos toques. */
  id: string;
  aparencia: AparenciaId;
  /** Animação de agora (focando, deslizando, comemorando, caindo na água). */
  animacao: AnimacaoFoca;
  apoio: { x: number; y: number };
  escalaFoca: number;
  /** Pontos de tela por pixel da arte. */
  escalaTela: number;
  /** Virada para a direita (a arte olha para a esquerda). */
  olhaParaDireita: boolean;
  /** Chegando deslizando a partir deste ponto do cenário (só na montagem). */
  vemDe?: { x: number; y: number } | null;
  saindo: MotivoSaida | null;
  /** Pode dar passinhos à toa de vez em quando. */
  passeia: boolean;
  /** Muda a cada "Força!" (mandada ou recebida): um peixinho sobe da foca. */
  forca: string | null;
  rotulo: string;
  dica?: string;
  onTocar: (id: string) => void;
  onSegurar?: (id: string) => void;
}

/** Uma foca da Banquisa do Foco: sombra, arte animada e a área de toque no corpo. */
export const FocaNaCena = memo(function FocaNaCena({
  id,
  aparencia,
  animacao,
  apoio,
  escalaFoca,
  escalaTela,
  olhaParaDireita,
  vemDe,
  saindo,
  passeia,
  forca,
  rotulo,
  dica,
  onTocar,
  onSegurar,
}: FocaNaCenaProps) {
  const caixa = caixaDaFoca(apoio, escalaFoca, escalaTela);
  const px = escalaFoca * escalaTela; // pontos de tela por pixel da imagem da foca

  // Chegada: começa deslocada até o ponto de origem e desliza até o cantinho.
  const [entrada] = useState(() => {
    const de = vemDe ?? apoio;
    return new Animated.ValueXY({ x: (de.x - apoio.x) * escalaTela, y: (de.y - apoio.y) * escalaTela });
  });
  const [chegando, setChegando] = useState(!!vemDe);
  useEffect(() => {
    if (!vemDe) return;
    const animacaoEntrada = Animated.timing(entrada, {
      toValue: { x: 0, y: 0 },
      duration: DURACAO_ENTRADA,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    animacaoEntrada.start(() => setChegando(false));
    return () => animacaoEntrada.stop();
    // Só na montagem: a origem não muda depois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Passinhos à toa: anda um pouco para um lado e volta.
  const [passo] = useState(() => new Animated.Value(0));
  const [passeio, setPasseio] = useState<null | { lado: 1 | -1; volta: boolean }>(null);
  const podePassear = passeia && !saindo && !chegando;
  useEffect(() => {
    if (!podePassear) return;
    let ativo = true;
    let espera: ReturnType<typeof setTimeout>;
    let movimento: Animated.CompositeAnimation | null = null;

    const agendar = () => {
      espera = setTimeout(passear, PASSEIO_MIN + Math.random() * (PASSEIO_MAX - PASSEIO_MIN));
    };
    const passear = () => {
      if (!ativo) return;
      const lado: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      const ida = DURACAO_ANIMACAO.andando;
      setPasseio({ lado, volta: false });
      movimento = Animated.timing(passo, { toValue: lado * PASSO * escalaTela, duration: ida, useNativeDriver: true });
      movimento.start(({ finished }) => {
        if (!ativo || !finished) return;
        setPasseio({ lado, volta: true });
        movimento = Animated.timing(passo, { toValue: 0, duration: ida, useNativeDriver: true });
        movimento.start(({ finished: fim }) => {
          if (!ativo || !fim) return;
          setPasseio(null);
          agendar();
        });
      });
    };
    agendar();
    return () => {
      ativo = false;
      clearTimeout(espera);
      movimento?.stop();
      passo.setValue(0);
      setPasseio(null);
    };
  }, [podePassear, passo, escalaTela]);

  // Saída: comemorando, some aos poucos no fim; caindo na água, esconde ao terminar
  // (o último quadro já é vazio; esconder garante, se o aparelho repetir a animação).
  const [opacidade] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!saindo) return;
    const fim =
      saindo === 'concluiu'
        ? Animated.sequence([
            Animated.delay(SUMIR_EM),
            Animated.timing(opacidade, { toValue: 0, duration: 380, useNativeDriver: true }),
          ])
        : Animated.sequence([
            Animated.delay(DURACAO_ANIMACAO['caindo-na-agua'] - 40),
            Animated.timing(opacidade, { toValue: 0, duration: 0, useNativeDriver: true }),
          ]);
    fim.start();
    return () => fim.stop();
  }, [saindo, opacidade]);

  // Durante um passeio, anda virada para onde vai.
  let animacaoAtual = animacao;
  let paraDireita = olhaParaDireita;
  if (passeio && !saindo) {
    animacaoAtual = 'andando';
    const indo = passeio.volta ? -passeio.lado : passeio.lado;
    paraDireita = indo > 0;
  } else if (chegando && vemDe) {
    paraDireita = apoio.x > vemDe.x;
  }

  const sombra = { largura: 120 * px, altura: 34 * px };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.caixa,
        {
          left: caixa.left,
          top: caixa.top,
          width: caixa.lado,
          height: caixa.lado,
          opacity: opacidade,
          transform: [{ translateX: Animated.add(entrada.x, passo) }, { translateY: entrada.y }],
        },
      ]}
    >
      {saindo === 'desistiu' ? null : (
        <View
          pointerEvents="none"
          style={[
            styles.sombra,
            {
              left: APOIO.x * px - sombra.largura / 2,
              top: APOIO.y * px - sombra.altura / 2,
              width: sombra.largura,
              height: sombra.altura,
              borderRadius: sombra.largura / 2,
            },
          ]}
        />
      )}
      <Image
        // Nova montagem a cada troca: as animações de uma vez começam do primeiro quadro.
        key={animacaoAtual}
        source={FOCAS_DA_BANQUISA[aparencia][animacaoAtual]}
        style={[styles.arte, paraDireita && styles.espelhada]}
        contentFit="contain"
        pointerEvents="none"
        accessible={false}
      />
      {forca ? <PeixeSubindo key={forca} px={px} /> : null}
      <Pressable
        onPress={() => onTocar(id)}
        onLongPress={onSegurar ? () => onSegurar(id) : undefined}
        delayLongPress={450}
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        accessibilityHint={dica}
        style={{
          position: 'absolute',
          left: (APOIO.x - 72) * px,
          top: (APOIO.y - 170) * px,
          width: 144 * px,
          height: 190 * px,
        }}
      />
    </Animated.View>
  );
});

/** Peixinho da reação "Força!" subindo da foca e sumindo. */
function PeixeSubindo({ px }: { px: number }) {
  const [subida] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animacao = Animated.timing(subida, {
      toValue: 1,
      duration: 1800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [subida]);

  const lado = 96 * px;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: APOIO.x * px - lado / 2,
        top: (APOIO.y - 230) * px,
        width: lado,
        height: lado,
        opacity: subida.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: subida.interpolate({ inputRange: [0, 1], outputRange: [20 * px, -70 * px] }) },
          { scale: subida.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.1, 1] }) },
        ],
      }}
    >
      <Image source={CENARIO_DA_BANQUISA.peixeReacao} style={styles.arte} contentFit="contain" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  caixa: {
    position: 'absolute',
  },
  sombra: {
    position: 'absolute',
    backgroundColor: 'rgba(35, 80, 110, 0.22)',
  },
  arte: {
    width: '100%',
    height: '100%',
  },
  espelhada: {
    transform: [{ scaleX: -1 }],
  },
});

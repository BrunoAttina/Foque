import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

import { cores, espaco, raio, tipografia } from '../../theme';
import { CENARIO_DA_BANQUISA } from './imagensBanquisa';

/** Quanto tempo cada aviso fica na tela. */
const DURACAO_AVISO = 4000;

/**
 * Aviso discreto na tela do foco: "@teste mandou força! 🐟". Um de cada vez;
 * some sozinho e chama onFim para mostrar o próximo da fila.
 */
export function AvisoForca({ username, onFim }: { username: string; onFim: () => void }) {
  const [opacidade] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animacao = Animated.sequence([
      Animated.timing(opacidade, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(DURACAO_AVISO - 500),
      Animated.timing(opacidade, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animacao.start(({ finished }) => {
      if (finished) onFim();
    });
    return () => animacao.stop();
  }, [opacidade, onFim]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.aviso,
        {
          opacity: opacidade,
          transform: [{ translateY: opacidade.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
        },
      ]}
      accessibilityLiveRegion="polite"
    >
      <Image source={CENARIO_DA_BANQUISA.peixeReacao} style={styles.peixe} contentFit="contain" />
      <Text style={styles.texto} numberOfLines={1}>
        @{username} mandou força!
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    position: 'absolute',
    alignSelf: 'center',
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    maxWidth: '100%',
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.full,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    paddingLeft: espaco.xs,
    paddingRight: espaco.md,
    paddingVertical: 2,
    shadowColor: cores.arcticDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
    zIndex: 3000,
  },
  peixe: {
    width: 32,
    height: 32,
  },
  texto: {
    ...tipografia.labelLg,
    color: cores.primary,
    flexShrink: 1,
  },
});

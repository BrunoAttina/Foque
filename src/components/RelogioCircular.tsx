import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores } from '../theme';

interface RelogioCircularProps {
  /** Diâmetro, em pontos. */
  tamanho: number;
  /** Progresso de 0 a 1: o anel enche no sentido horário, a partir do topo. */
  fracao: number;
  /** Espessura do anel. */
  espessura?: number;
  corAnel?: string;
  corTrilho?: string;
  children?: ReactNode;
}

/**
 * Círculo do cronômetro com o progresso em volta, como um relógio passando.
 * Feito só com Views: duas metades de anel giram dentro de recortes à direita e à esquerda.
 */
export function RelogioCircular({
  tamanho,
  fracao,
  espessura = 10,
  corAnel = cores.mint,
  corTrilho = cores.primaryFixed,
  children,
}: RelogioCircularProps) {
  const graus = Math.min(1, Math.max(0, fracao)) * 360;
  // Metade direita: 0° a 180°. Metade esquerda: 180° a 360°.
  const direita = Math.min(graus, 180);
  const esquerda = Math.max(0, graus - 180);
  const metade = tamanho / 2;

  // Meio anel colorido em cima e à direita; girado 45° ocupa a metade direita do círculo.
  const meioAnel = {
    width: tamanho,
    height: tamanho,
    borderRadius: metade,
    borderWidth: espessura,
    borderTopColor: corAnel,
    borderRightColor: corAnel,
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  } as const;

  return (
    <View style={[styles.area, { width: tamanho, height: tamanho, borderRadius: metade }]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: metade, borderWidth: espessura, borderColor: corTrilho },
        ]}
      />

      {/* Recorte da metade direita. */}
      <View style={[styles.recorte, { left: metade, width: metade, height: tamanho }]}>
        <View style={[meioAnel, { marginLeft: -metade, transform: [{ rotate: `${direita - 135}deg` }] }]} />
      </View>

      {/* Recorte da metade esquerda. */}
      {esquerda > 0 ? (
        <View style={[styles.recorte, { left: 0, width: metade, height: tamanho }]}>
          <View style={[meioAnel, { transform: [{ rotate: `${esquerda + 45}deg` }] }]} />
        </View>
      ) : null}

      <View style={styles.conteudo}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    backgroundColor: cores.surfaceContainerLowest,
    shadowColor: cores.arcticDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 4,
  },
  recorte: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  conteudo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

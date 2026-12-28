import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { AparenciaId } from '../domain/aparencias';
import { useAparenciaAtual } from '../store/aparencia';
import { cores } from '../theme';
import { IMAGENS_FOQUE } from './imagensFoque';

/** Lado das artes, em pixels. */
const LADO_ARTE = 400;

/**
 * Centro do desenho em cada acenando.gif, medido em todos os quadros (o braço levantado conta).
 * O desenho não fica no meio do arquivo; sem compensar, ele aparece torto dentro do círculo.
 */
const CENTRO_ACENANDO: Record<AparenciaId, { x: number; y: number }> = {
  padrao: { x: 235, y: 218 },
  bebe: { x: 222, y: 209 },
  careca: { x: 211, y: 240 },
  ninja: { x: 217, y: 218 },
  princesa: { x: 218, y: 196 },
};

/** O Foque da conta acenando, centralizado dentro de um círculo. */
export function FoqueNoCirculo({ tamanho = 84 }: { tamanho?: number }) {
  const aparencia = useAparenciaAtual();
  const arte = tamanho * 0.94;
  const centro = CENTRO_ACENANDO[aparencia];
  const mover = (posicao: number) => ((LADO_ARTE / 2 - posicao) / LADO_ARTE) * arte;

  return (
    <View
      style={[styles.circulo, { width: tamanho, height: tamanho, borderRadius: tamanho / 2 }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Foque, a foca, acenando"
    >
      <Image
        key={aparencia}
        source={IMAGENS_FOQUE[aparencia].acenando}
        style={{
          width: arte,
          height: arte,
          transform: [{ translateX: mover(centro.x) }, { translateY: mover(centro.y) }],
        }}
        contentFit="contain"
        transition={null}
        autoplay
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    backgroundColor: cores.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

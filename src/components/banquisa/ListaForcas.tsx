import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { textoHa } from '../../domain/focoAtivo';
import { cores, espaco, raio, tipografia } from '../../theme';
import { CENARIO_DA_BANQUISA } from './imagensBanquisa';
import type { ForcaNaLista } from './useCenaBanquisa';

/** Altura da lista (uma linha), para a tela reservar o espaço. */
export const ALTURA_LISTA_FORCAS = 30;

/**
 * Reações "Força! 🐟" recebidas neste foco, abaixo da banquisa: uma pílula por amigo,
 * da mais nova para a mais antiga, rolando para o lado se não couberem.
 */
export function ListaForcas({ recebidas, agora }: { recebidas: ForcaNaLista[]; agora: number }) {
  return (
    <View
      style={styles.area}
      accessible
      accessibilityLabel={
        recebidas.length === 0
          ? 'Nenhum amigo mandou força ainda.'
          : `Força recebida de ${recebidas.map((f) => `@${f.username}`).join(', ')}`
      }
    >
      <Image source={CENARIO_DA_BANQUISA.peixeReacao} style={styles.peixe} contentFit="contain" />
      {recebidas.length === 0 ? (
        <Text style={styles.vazio} numberOfLines={1}>
          Nenhum amigo mandou força ainda.
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pilulas}
          style={styles.rolagem}
        >
          {recebidas.map((f) => (
            <View key={f.id} style={styles.pilula}>
              <Text style={styles.nome}>@{f.username}</Text>
              <Text style={styles.quando}>{textoHa(agora - f.em)}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    width: '100%',
    height: ALTURA_LISTA_FORCAS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
  },
  peixe: {
    width: 24,
    height: 24,
  },
  vazio: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
    flexShrink: 1,
  },
  rolagem: {
    flex: 1,
  },
  pilulas: {
    gap: espaco.xs,
    alignItems: 'center',
  },
  pilula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    backgroundColor: cores.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    borderRadius: raio.full,
    paddingHorizontal: espaco.sm + 2,
    paddingVertical: 3,
  },
  nome: {
    ...tipografia.labelMd,
    color: cores.primary,
  },
  quando: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
});

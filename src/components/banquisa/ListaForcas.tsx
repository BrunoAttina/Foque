import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { textoHa } from '../../domain/focoAtivo';
import { cores, espaco, fontes, raio, sombraCartao, tipografia } from '../../theme';
import { Avatar } from '../Avatar';
import { CENARIO_DA_BANQUISA } from './imagensBanquisa';
import type { ForcaNaLista } from './useCenaBanquisa';

/** Por quanto tempo a reação que acabou de chegar fica destacada. */
const DESTAQUE_MS = 15_000;

/** Cartão "Força dos amigos": as reações "Força! 🐟" recebidas neste foco, da mais nova para a mais antiga. */
export function ListaForcas({ recebidas, agora }: { recebidas: ForcaNaLista[]; agora: number }) {
  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalho}>
        <Image source={CENARIO_DA_BANQUISA.peixeReacao} style={styles.peixe} contentFit="contain" />
        <Text style={styles.titulo} accessibilityRole="header">
          Força dos amigos
        </Text>
        {recebidas.length > 0 ? (
          <View style={styles.contador} accessibilityLabel={`${recebidas.length} reações`}>
            <Text style={styles.textoContador}>{recebidas.length}</Text>
          </View>
        ) : (
          <Text style={styles.vazio}>nenhuma ainda</Text>
        )}
      </View>

      {recebidas.length === 0 ? null : (
        <View style={styles.lista}>
          {recebidas.map((f) => {
            const nova = agora - f.em < DESTAQUE_MS;
            return (
              <View
                key={f.id}
                style={[styles.linha, nova && styles.linhaNova]}
                accessible
                accessibilityLabel={`@${f.username} mandou força, ${textoHa(agora - f.em)}`}
              >
                <Avatar username={f.username} aparencia={f.aparencia} tamanho={36} />
                <View style={styles.textos}>
                  <Text style={styles.nome} numberOfLines={1}>
                    @{f.username}
                  </Text>
                  <Text style={styles.acao}>mandou força! 🐟</Text>
                </View>
                <Text style={[styles.quando, nova && styles.quandoNova]}>{textoHa(agora - f.em)}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    width: '100%',
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.xl,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    padding: espaco.sm + 4,
    gap: espaco.sm,
    ...sombraCartao,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  peixe: {
    width: 28,
    height: 28,
  },
  titulo: {
    fontFamily: fontes.outfitBold,
    fontSize: 16,
    lineHeight: 22,
    color: cores.primary,
    flex: 1,
  },
  contador: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 6,
    backgroundColor: cores.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoContador: {
    ...tipografia.labelMd,
    color: '#ffffff',
  },
  vazio: {
    ...tipografia.bodySm,
    color: cores.outline,
  },
  lista: {
    gap: espaco.xs,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    borderRadius: raio.lg,
    paddingHorizontal: espaco.sm,
    paddingVertical: 6,
    backgroundColor: cores.surfaceContainerLow,
  },
  linhaNova: {
    backgroundColor: '#e3fbf0',
  },
  textos: {
    flex: 1,
  },
  nome: {
    ...tipografia.labelLg,
    color: cores.onSurface,
  },
  acao: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  quando: {
    ...tipografia.labelMd,
    color: cores.outline,
  },
  quandoNova: {
    color: cores.secondary,
  },
});

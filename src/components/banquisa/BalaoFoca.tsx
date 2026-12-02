import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, espaco, raio, tipografia } from '../../theme';

/** Estado do botão "Força! 🐟" do balão. */
export type EstadoForca = 'pode' | 'enviando' | 'enviada' | 'erro';

export const LARGURA_BALAO = 172;

interface BalaoFocaProps {
  titulo: string;
  tarefa: string;
  situacao: string;
  /** Sem botão de força (a sua foca, ou um amigo saindo). */
  forca: EstadoForca | null;
  erro?: string | null;
  onForca?: () => void;
  /** Posição dentro da cena. */
  left: number;
  top: number;
  onMedir?: (altura: number) => void;
}

/** Balão de fala de uma foca da banquisa: quem é, o que está focando e quanto falta. */
export function BalaoFoca({ titulo, tarefa, situacao, forca, erro, onForca, left, top, onMedir }: BalaoFocaProps) {
  return (
    <View
      style={[styles.balao, { left, top }]}
      onLayout={(e) => onMedir?.(Math.round(e.nativeEvent.layout.height))}
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.titulo} numberOfLines={1}>
        {titulo}
      </Text>
      <Text style={styles.tarefa} numberOfLines={1}>
        {tarefa}
      </Text>
      <Text style={styles.situacao}>{situacao}</Text>
      {forca ? (
        <Pressable
          onPress={forca === 'pode' || forca === 'erro' ? onForca : undefined}
          disabled={forca === 'enviando' || forca === 'enviada'}
          accessibilityRole="button"
          accessibilityState={{ disabled: forca === 'enviando' || forca === 'enviada' }}
          style={({ pressed }) => [
            styles.botao,
            forca === 'enviada' && styles.botaoFeito,
            pressed && styles.botaoApertado,
          ]}
        >
          <Text style={[styles.textoBotao, forca === 'enviada' && styles.textoFeito]}>
            {forca === 'enviando' ? 'Mandando…' : forca === 'enviada' ? 'Força enviada ✓' : 'Força! 🐟'}
          </Text>
        </Pressable>
      ) : null}
      {erro ? <Text style={styles.erro}>{erro}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  balao: {
    position: 'absolute',
    width: LARGURA_BALAO,
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.lg,
    paddingHorizontal: espaco.sm + 2,
    paddingVertical: 6,
    gap: 1,
    shadowColor: cores.arcticDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
    zIndex: 2000,
  },
  titulo: {
    ...tipografia.labelLg,
    color: cores.onSurface,
  },
  tarefa: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  situacao: {
    ...tipografia.labelMd,
    color: cores.primary,
  },
  botao: {
    marginTop: espaco.xs,
    alignSelf: 'flex-start',
    backgroundColor: cores.primaryFixed,
    borderRadius: raio.full,
    paddingHorizontal: espaco.sm + 4,
    paddingVertical: 4,
  },
  botaoFeito: {
    backgroundColor: cores.secondaryContainer,
  },
  botaoApertado: {
    opacity: 0.7,
  },
  textoBotao: {
    ...tipografia.labelMd,
    color: cores.onPrimaryContainer,
  },
  textoFeito: {
    color: cores.onSecondaryContainer,
  },
  erro: {
    ...tipografia.bodySm,
    color: cores.error,
  },
});

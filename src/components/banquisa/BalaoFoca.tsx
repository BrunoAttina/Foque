import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, espaco, raio, tipografia } from '../../theme';

/** Estado do botão "Dar +1 ponto" do balão. 'repetido': este foco do amigo já recebeu ponto seu. */
export type EstadoPonto = 'pode' | 'enviando' | 'enviado' | 'repetido' | 'erro';

export const LARGURA_BALAO = 172;

interface BalaoFocaProps {
  titulo: string;
  tarefa: string;
  situacao: string;
  /** Sem botão de dar ponto (a sua foca, ou um amigo saindo). */
  ponto: EstadoPonto | null;
  erro?: string | null;
  onPonto?: () => void;
  /** Posição dentro da cena. */
  left: number;
  top: number;
  onMedir?: (altura: number) => void;
}

/** Balão de fala de uma foca da banquisa: quem é, o que está focando e quanto falta. */
export function BalaoFoca({ titulo, tarefa, situacao, ponto, erro, onPonto, left, top, onMedir }: BalaoFocaProps) {
  const feito = ponto === 'enviado' || ponto === 'repetido';
  const travado = feito || ponto === 'enviando';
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
      {ponto ? (
        <Pressable
          onPress={ponto === 'pode' || ponto === 'erro' ? onPonto : undefined}
          disabled={travado}
          accessibilityRole="button"
          accessibilityState={{ disabled: travado }}
          style={({ pressed }) => [styles.botao, feito && styles.botaoFeito, pressed && styles.botaoApertado]}
        >
          <Text style={[styles.textoBotao, feito && styles.textoFeito]}>
            {ponto === 'enviando'
              ? 'Enviando…'
              : ponto === 'enviado'
                ? 'Ponto enviado ✓'
                : ponto === 'repetido'
                  ? 'Já deu ponto neste foco ✓'
                  : 'Dar +1 ponto 🐟'}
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

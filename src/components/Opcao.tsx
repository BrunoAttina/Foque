import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, espaco, raio, tipografia } from '../theme';

interface OpcaoProps {
  /** caixa: marca e desmarca · escolha: uma entre várias */
  tipo: 'caixa' | 'escolha';
  marcada: boolean;
  onPress: () => void;
  /** Texto lido pelo leitor de tela. */
  rotulo: string;
  /** Texto da opção; pode ter links. */
  children: ReactNode;
  desativada?: boolean;
}

const ICONES = {
  caixa: { sim: 'check-box', nao: 'check-box-outline-blank' },
  escolha: { sim: 'radio-button-checked', nao: 'radio-button-unchecked' },
} as const;

/** Placa de gelo com uma caixa de marcar ou uma opção de escolha única. */
export function Opcao({ tipo, marcada, onPress, rotulo, children, desativada }: OpcaoProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desativada}
      accessibilityRole={tipo === 'caixa' ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: marcada, disabled: desativada }}
      accessibilityLabel={rotulo}
      style={({ pressed }) => [styles.opcao, marcada && styles.marcada, (pressed || desativada) && { opacity: 0.6 }]}
    >
      <MaterialIcons
        name={ICONES[tipo][marcada ? 'sim' : 'nao']}
        size={24}
        color={marcada ? cores.primary : cores.outline}
      />
      <View style={styles.conteudo}>
        <Text style={styles.texto}>{children}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + 4,
    minHeight: 52,
    paddingVertical: espaco.sm + 4,
    paddingHorizontal: espaco.md,
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.lg,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
  },
  marcada: {
    backgroundColor: cores.primaryFixed,
    borderColor: cores.primaryContainer,
  },
  conteudo: {
    flex: 1,
  },
  texto: {
    ...tipografia.bodyMd,
    color: cores.onSurface,
  },
});

import { HeaderHeightContext } from 'expo-router/react-navigation';
import { type ReactNode, useContext } from 'react';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';

import { cores } from '../theme';

/**
 * Base das telas com campos de texto: encolhe a área rolável quando o teclado abre,
 * para o campo e os botões não ficarem embaixo dele.
 * No Android a janela não encolhe mais sozinha (tela de ponta a ponta), então vale para os dois sistemas.
 */
export function AreaComTeclado({ children }: { children: ReactNode }) {
  // Nas telas com cabeçalho, a área começa abaixo dele. Sem cabeçalho, a altura é zero.
  const alturaCabecalho = useContext(HeaderHeightContext) ?? 0;

  return (
    <KeyboardAvoidingView style={styles.area} behavior="padding" keyboardVerticalOffset={alturaCabecalho}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    backgroundColor: cores.surface,
  },
});

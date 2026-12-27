import { Linking, Pressable, StyleSheet, Text } from 'react-native';

import { LINK_PRIVACIDADE } from '../domain/links';
import { cores, tipografia } from '../theme';

/** Abre a Política de Privacidade no navegador. A Google Play exige o link dentro do app. */
export function LinkPrivacidade() {
  return (
    <Pressable
      onPress={() => void Linking.openURL(LINK_PRIVACIDADE).catch(() => undefined)}
      accessibilityRole="link"
      hitSlop={12}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.texto}>Política de Privacidade</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'center',
  },
  texto: {
    ...tipografia.labelLg,
    color: cores.primary,
  },
});

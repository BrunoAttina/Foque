import { Linking, StyleSheet, Text, View } from 'react-native';

import { LINK_PRIVACIDADE, LINK_TERMOS } from '../domain/links';
import { cores, espaco, tipografia } from '../theme';

/** Abre uma página do Foque no navegador. */
export function abrirPagina(link: string) {
  void Linking.openURL(link).catch(() => undefined);
}

/** Termos de Uso e Política de Privacidade. A Google Play exige os links dentro do app. */
export function LinksLegais() {
  return (
    <View style={styles.links}>
      <Text accessibilityRole="link" style={styles.link} onPress={() => abrirPagina(LINK_TERMOS)}>
        Termos de Uso
      </Text>
      <Text accessibilityRole="link" style={styles.link} onPress={() => abrirPagina(LINK_PRIVACIDADE)}>
        Política de Privacidade
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: espaco.md,
  },
  link: {
    ...tipografia.labelLg,
    color: cores.primary,
    paddingVertical: espaco.sm + 4,
    paddingHorizontal: espaco.xs,
  },
});

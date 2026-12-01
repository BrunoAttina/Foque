import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, fontes, raio } from '../theme';

interface SinoNotificacoesProps {
  quantidade: number;
  onPress: () => void;
}

/** Botão de sino com o número de notificações de amizade em cima (some quando é zero). */
export function SinoNotificacoes({ quantidade, onPress }: SinoNotificacoesProps) {
  const texto = quantidade > 99 ? '99+' : String(quantidade);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        quantidade > 0
          ? `Notificações de amizade: ${quantidade} ${quantidade === 1 ? 'nova' : 'novas'}`
          : 'Notificações de amizade'
      }
      hitSlop={8}
      style={({ pressed }) => [styles.botao, pressed && { opacity: 0.7 }]}
    >
      <MaterialIcons name={quantidade > 0 ? 'notifications-active' : 'notifications-none'} size={26} color={cores.primary} />
      {quantidade > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.textoBadge}>{texto}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    width: 48,
    height: 48,
    borderRadius: raio.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: cores.iceBorder,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    backgroundColor: cores.amber,
    borderWidth: 2,
    borderColor: cores.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBadge: {
    fontFamily: fontes.jakartaExtraBold,
    fontSize: 11,
    lineHeight: 14,
    color: '#ffffff',
  },
});

import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ErroAuth } from '../services/auth';
import { entrarComGoogle } from '../services/loginGoogle';
import { cores, espaco, fontes, raio, tipografia } from '../theme';

interface BotaoGoogleProps {
  /** Mostra o erro na tela que tem o botão. */
  onErro: (mensagem: string | null) => void;
  desativado?: boolean;
}

/** "Entrar com Google". Ao entrar, o layout raiz leva para o app (ou para escolher o @). */
export function BotaoGoogle({ onErro, desativado }: BotaoGoogleProps) {
  const [entrando, setEntrando] = useState(false);

  async function entrar() {
    onErro(null);
    setEntrando(true);
    try {
      const resultado = await entrarComGoogle();
      if (resultado?.contaUnida) {
        Alert.alert(
          'Contas unidas',
          `Sua conta Google${resultado.email ? ` (${resultado.email})` : ''} foi ligada à conta que você já tinha no Foque, com o mesmo e-mail. ` +
            'Seus pontos, focos e conquistas continuam os mesmos, e agora dá para entrar com o Google ou com e-mail e senha.',
        );
      }
    } catch (e) {
      onErro(e instanceof ErroAuth ? e.message : 'Não foi possível entrar com o Google. Tente de novo.');
    } finally {
      setEntrando(false);
    }
  }

  return (
    <Pressable
      onPress={entrar}
      disabled={desativado || entrando}
      accessibilityRole="button"
      accessibilityLabel="Entrar com Google"
      style={({ pressed }) => [styles.botao, (pressed || entrando) && { opacity: 0.7 }]}
    >
      <View style={styles.conteudo}>
        {entrando ? (
          <ActivityIndicator color={cores.primary} />
        ) : (
          <Text style={styles.g}>
            <Text style={{ color: '#4285F4' }}>G</Text>
          </Text>
        )}
        <Text style={styles.texto}>{entrando ? 'Entrando…' : 'Entrar com Google'}</Text>
      </View>
    </Pressable>
  );
}

/** Linha "ou" entre o login com e-mail e o com Google. */
export function SeparadorOu() {
  return (
    <View style={styles.separador}>
      <View style={styles.linha} />
      <Text style={styles.ou}>ou</Text>
      <View style={styles.linha} />
    </View>
  );
}

const styles = StyleSheet.create({
  botao: {
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.full,
    borderWidth: 2,
    borderColor: cores.outlineVariant,
    paddingVertical: espaco.sm + 4,
    paddingHorizontal: espaco.md,
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.sm,
  },
  g: {
    fontFamily: fontes.outfitExtraBold,
    fontSize: 22,
    lineHeight: 24,
  },
  texto: {
    ...tipografia.labelLg,
    fontSize: 16,
    color: cores.onSurface,
  },
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  linha: {
    flex: 1,
    height: 1,
    backgroundColor: cores.outlineVariant,
  },
  ou: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
  },
});

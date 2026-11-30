import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { moedas as textoMoedas, pts } from '../domain/mensagens';
import { progressoNoNivel } from '../domain/niveis';
import { useAparenciaAtual } from '../store/aparencia';
import { useAuth } from '../store/auth';
import { useLoja } from '../store/loja';
import { useSessao } from '../store/sessao';
import { cores, espaco, fontes, raio, tipografia } from '../theme';
import { Avatar } from './Avatar';
import { BarraProgresso } from './BarraProgresso';

/** Cabeçalho das abas: nível com a barra até o próximo, saldo de moedas (leva à Loja); @ e avatar levam ao Perfil. */
export function CabecalhoApp() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const username = useAuth((s) => s.perfil?.username) ?? '';
  const pontos = useSessao((s) => s.pontosTotais);
  const p = progressoNoNivel(pontos);
  const aparencia = useAparenciaAtual();
  const moedas = useLoja((s) => s.moedas);

  return (
    <View style={[styles.cabecalho, { paddingTop: insets.top + espaco.sm }]}>
      <View
        style={styles.nivel}
        accessible
        accessibilityLabel={`Nível de foco ${p.nivel}: ${pontos} de ${p.proximo} pontos para o próximo nível`}
      >
        <Text style={styles.textoNivel}>Nv.{p.nivel}</Text>
        <View style={styles.progresso}>
          <BarraProgresso fracao={p.fracao} altura={12} />
          <Text style={styles.textoPontos} numberOfLines={1}>
            {pts(pontos)} / {pts(p.proximo)}
          </Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.moedas, pressed && { opacity: 0.6 }]}
        onPress={() => router.navigate('/loja')}
        accessibilityRole="button"
        accessibilityLabel={`${textoMoedas(moedas)}, abrir a loja`}
        hitSlop={6}
      >
        <MaterialIcons name="paid" size={18} color={cores.amber} />
        <Text style={styles.textoMoedas} numberOfLines={1}>
          {moedas}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.usuario, pressed && { opacity: 0.6 }]}
        onPress={() => router.navigate('/perfil')}
        accessibilityRole="button"
        accessibilityLabel={`@${username}, abrir perfil`}
        hitSlop={8}
      >
        <Text style={styles.username} numberOfLines={1}>
          @{username}
        </Text>
        <Avatar username={username} aparencia={aparencia} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaco.sm,
    paddingHorizontal: espaco.margemMobile,
    paddingBottom: espaco.sm,
    backgroundColor: cores.surface,
    shadowColor: cores.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 2,
    zIndex: 10,
  },
  nivel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    maxWidth: 200,
  },
  textoNivel: {
    fontFamily: fontes.outfitExtraBold,
    fontSize: 18,
    color: cores.primary,
  },
  progresso: {
    flex: 1,
    gap: 2,
  },
  textoPontos: {
    ...tipografia.labelSm,
    color: cores.onSurfaceVariant,
  },
  moedas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: cores.surfaceContainerLow,
    borderRadius: raio.full,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    paddingHorizontal: espaco.sm,
    paddingVertical: 3,
  },
  textoMoedas: {
    ...tipografia.labelLg,
    color: cores.onSurface,
    fontVariant: ['tabular-nums'],
  },
  usuario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    flexShrink: 1,
  },
  username: {
    ...tipografia.headlineSm,
    color: cores.primary,
    flexShrink: 1,
  },
});

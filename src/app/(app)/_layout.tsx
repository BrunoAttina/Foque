import { Stack } from 'expo-router';

import { useNotificacoes } from '../../components/useNotificacoes';
import { useSincronizarAparencia } from '../../store/aparencia';
import { cores, fontes } from '../../theme';

// Pilha do app logado: as abas embaixo e as telas que abrem por cima delas.
export default function AppLayout() {
  useSincronizarAparencia();
  useNotificacoes();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: cores.surface },
        headerStyle: { backgroundColor: cores.surface },
        headerTintColor: cores.primary,
        headerTitleStyle: { fontFamily: fontes.outfitBold, color: cores.primary },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="sessao" options={{ gestureEnabled: false }} />
      <Stack.Screen name="resultado" options={{ gestureEnabled: false }} />
      <Stack.Screen name="usuario/[username]" options={{ headerShown: true, title: 'Perfil' }} />
      <Stack.Screen name="historico" options={{ headerShown: true, title: 'Histórico de focos' }} />
      <Stack.Screen name="conquistas" options={{ headerShown: true, title: 'Conquistas' }} />
      <Stack.Screen name="notificacoes" options={{ headerShown: true, title: 'Notificações de amizade' }} />
      <Stack.Screen name="avisos" options={{ headerShown: true, title: 'Notificações' }} />
      <Stack.Screen name="denunciar" options={{ headerShown: true, title: 'Denunciar' }} />
      <Stack.Screen name="bloqueados" options={{ headerShown: true, title: 'Pessoas bloqueadas' }} />
      <Stack.Screen name="excluir-conta" options={{ headerShown: true, title: 'Excluir conta' }} />
      <Stack.Screen name="apresentacao" />
    </Stack>
  );
}

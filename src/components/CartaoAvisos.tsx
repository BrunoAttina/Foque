import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { pedirPermissao, registrarAparelho, verPermissao } from '../services/notificacoes';
import { useAuth } from '../store/auth';
import { useAvisos } from '../store/avisos';
import { usePrimeirosPassos } from '../store/primeirosPassos';
import { cartao, cores, espaco, tipografia } from '../theme';
import { Botao } from './Botao';

/**
 * Oferece as notificações na aba Focar, uma vez só, antes de o celular pedir a permissão.
 * Conta nova só vê depois do primeiro foco: antes disso, o cartão de Primeiros passos basta.
 */
export function CartaoAvisos() {
  const respondido = useAvisos((s) => s.conviteRespondido);
  const passosFechados = useAuth((s) => s.perfil?.passosDispensadosEm !== null);
  const jaFocou = usePrimeirosPassos((s) => s.dados?.feitos.concluir_foco ?? false);
  const [podePedir, setPodePedir] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (respondido) return;
      void verPermissao().then((p) => setPodePedir(!p.concedida && p.podePedir));
    }, [respondido]),
  );

  if (respondido || !podePedir || (!passosFechados && !jaFocou)) return null;

  async function ativar() {
    const { concedida } = await pedirPermissao();
    useAvisos.setState({ conviteRespondido: true });
    if (concedida) void registrarAparelho();
  }

  return (
    <View style={[cartao, styles.cartao]}>
      <View style={styles.cabecalho}>
        <MaterialIcons name="notifications-active" size={22} color={cores.primary} />
        <Text style={styles.titulo} accessibilityRole="header">
          Quer que eu te avise?
        </Text>
      </View>
      <Text style={styles.texto}>
        Mostro quanto falta para o foco acabar na tela bloqueada e aviso quando ele termina, quando alguém
        pede sua amizade e quando seus amigos estão focando. Sem exagero, e você escolhe tudo no Perfil.
      </Text>
      <Botao titulo="Ativar notificações" icone="notifications" onPress={ativar} />
      <Botao
        titulo="Agora não"
        variante="secundario"
        onPress={() => useAvisos.setState({ conviteRespondido: true })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.sm,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  titulo: {
    ...tipografia.headlineSm,
    color: cores.primary,
    flex: 1,
  },
  texto: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    marginBottom: espaco.xs,
  },
});

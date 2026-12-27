import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { Campo } from '../../components/Campo';
import { normalizarUsername } from '../../domain/usuario';
import { ErroAuth, excluirConta } from '../../services/auth';
import { useAuth } from '../../store/auth';
import { cartao, cores, espaco, tipografia } from '../../theme';

const O_QUE_SOME = [
  'Seu @ e seu perfil',
  'Focos, histórico, pontos e nível',
  'Moedas, compras e conquistas',
  'Amigos e pedidos de amizade',
];

// Exclusão da conta, exigida pela Google Play. Ver Documentacao/publicacao.md, item 4.
export default function TelaExcluirConta() {
  const username = useAuth((s) => s.perfil?.username) ?? '';
  const meuId = useAuth((s) => s.session?.user.id);
  const [digitado, setDigitado] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const confere = username !== '' && normalizarUsername(digitado) === username;

  async function excluir() {
    if (!meuId) return;
    setErro(null);
    setExcluindo(true);
    try {
      // Ao terminar, o app sai da conta e o layout raiz volta para a tela de entrada.
      await excluirConta(meuId, username);
      Alert.alert('Conta excluída', 'Sua conta e seus dados foram apagados.');
    } catch (e) {
      setErro(e instanceof ErroAuth ? e.message : 'Algo deu errado. Tente de novo.');
      setExcluindo(false);
    }
  }

  function confirmar() {
    Alert.alert('Excluir sua conta?', 'Isso não pode ser desfeito.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir para sempre', style: 'destructive', onPress: () => void excluir() },
    ]);
  }

  return (
    <KeyboardAvoidingView style={styles.tela} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <View style={[cartao, styles.aviso]}>
          <Text style={styles.titulo}>Isto some para sempre:</Text>
          {O_QUE_SOME.map((item) => (
            <Text key={item} style={styles.texto}>
              • {item}
            </Text>
          ))}
        </View>

        <Text style={styles.texto}>Para confirmar, digite o seu @: {username}</Text>
        <Campo
          rotulo="Seu @"
          prefixo="@"
          value={digitado}
          onChangeText={setDigitado}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          maxLength={21}
          editable={!excluindo}
        />

        {erro ? <Text style={styles.erro}>{erro}</Text> : null}

        <Botao
          titulo={excluindo ? 'Excluindo…' : 'Excluir minha conta'}
          icone="delete-forever"
          variante="perigo"
          onPress={confirmar}
          desativado={!confere || excluindo}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  conteudo: {
    padding: espaco.margemMobile,
    gap: espaco.md,
    paddingBottom: espaco.xl,
  },
  aviso: {
    gap: espaco.xs,
  },
  titulo: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
  },
  texto: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
  },
  erro: {
    ...tipografia.bodySm,
    color: cores.error,
  },
});

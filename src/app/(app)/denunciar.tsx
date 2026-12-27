import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { Campo } from '../../components/Campo';
import { Opcao } from '../../components/Opcao';
import { DETALHE_MAXIMO, type MotivoDenuncia, MOTIVOS_DENUNCIA } from '../../domain/denuncia';
import { bloquearPessoa, denunciar, ErroModeracao } from '../../services/moderacao';
import { cores, espaco, rotuloSecao, tipografia } from '../../theme';

// Denunciar uma pessoa. Abre pelo perfil dela. Ver Documentacao/moderacao.md.
export default function TelaDenunciar() {
  const router = useRouter();
  const { id, username } = useLocalSearchParams<{ id: string; username: string }>();
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null);
  const [detalhe, setDetalhe] = useState('');
  const [bloquear, setBloquear] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    if (!motivo) return;
    setErro(null);
    setEnviando(true);
    try {
      // Se o bloqueio falhar, enviar de novo não cria outra denúncia: o banco atualiza a mesma.
      await denunciar(id, motivo, detalhe);
      if (bloquear) await bloquearPessoa(id);
    } catch (e) {
      setErro(e instanceof ErroModeracao ? e.message : 'Algo deu errado. Tente de novo.');
      setEnviando(false);
      return;
    }
    Alert.alert(
      'Denúncia enviada',
      bloquear
        ? `Obrigado por avisar. Vamos analisar, e você não verá mais @${username}.`
        : 'Obrigado por avisar. Vamos analisar.',
    );
    // Quem foi bloqueado não aparece mais: sai também do perfil.
    if (bloquear) router.dismiss(2);
    else router.back();
  }

  return (
    <KeyboardAvoidingView style={styles.tela} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={styles.texto}>
          O que há de errado com @{username}? A pessoa não fica sabendo que você denunciou.
        </Text>

        <View style={styles.opcoes} accessibilityRole="radiogroup">
          <Text style={rotuloSecao}>Motivo</Text>
          {MOTIVOS_DENUNCIA.map((m) => (
            <Opcao
              key={m.id}
              tipo="escolha"
              marcada={motivo === m.id}
              onPress={() => setMotivo(m.id)}
              rotulo={m.texto}
              desativada={enviando}
            >
              {m.texto}
            </Opcao>
          ))}
        </View>

        <Campo
          rotulo="Conte mais (opcional)"
          value={detalhe}
          onChangeText={setDetalhe}
          placeholder="O que aconteceu?"
          maxLength={DETALHE_MAXIMO}
          multiline
          style={styles.detalhe}
          editable={!enviando}
        />

        <Opcao
          tipo="caixa"
          marcada={bloquear}
          onPress={() => setBloquear(!bloquear)}
          rotulo={`Bloquear também @${username}`}
          desativada={enviando}
        >
          Bloquear também @{username}
        </Opcao>

        {erro ? <Text style={styles.erro}>{erro}</Text> : null}

        <Botao
          titulo={enviando ? 'Enviando…' : 'Enviar denúncia'}
          icone="flag"
          onPress={enviar}
          desativado={!motivo || enviando}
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
  opcoes: {
    gap: espaco.sm,
  },
  detalhe: {
    minHeight: 96,
    textAlignVertical: 'top',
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

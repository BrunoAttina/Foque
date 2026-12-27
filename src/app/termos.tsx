import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AceiteTermos, FALTA_ACEITE } from '../components/AceiteTermos';
import { BalaoFala } from '../components/BalaoFala';
import { Botao } from '../components/Botao';
import { Mascote } from '../components/Mascote';
import { aceitarTermos, ErroAuth, sair } from '../services/auth';
import { useAuth } from '../store/auth';
import { cartao, cores, espaco, tipografia } from '../theme';

const RESUMO = [
  'Use um @ e nomes de foco que não ofendam ninguém.',
  'Não incomode outras pessoas nem finja ser alguém.',
  'Viu algo errado? Você pode denunciar e bloquear.',
];

// Para quem ainda não aceitou os termos atuais: quem entrou com o Google e contas antigas.
export default function TelaTermos() {
  const recarregarPerfil = useAuth((s) => s.recarregarPerfil);
  const [aceito, setAceito] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function continuar() {
    if (!aceito) {
      setErro(FALTA_ACEITE);
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      await aceitarTermos();
      // Com o aceite salvo, o layout raiz leva para o app.
      await recarregarPerfil();
    } catch (e) {
      setErro(e instanceof ErroAuth ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.mascote}>
          <BalaoFala texto="Antes de entrar na água, humano: as regras do gelo. 🧊" />
          <Mascote tamanho={120} estado="acenando" />
        </View>

        <View>
          <Text style={styles.titulo}>Termos de Uso</Text>
          <Text style={styles.texto}>Para usar o Foque, você precisa aceitar os termos. Em resumo:</Text>
        </View>

        <View style={[cartao, styles.resumo]}>
          {RESUMO.map((item) => (
            <Text key={item} style={styles.texto}>
              • {item}
            </Text>
          ))}
        </View>

        <AceiteTermos aceito={aceito} onMudar={setAceito} desativado={enviando} />

        {erro ? <Text style={styles.erro}>{erro}</Text> : null}

        <Botao titulo={enviando ? 'Salvando…' : 'Continuar'} onPress={continuar} desativado={enviando} />
        <Botao titulo="Sair da conta" icone="logout" variante="secundario" onPress={sair} desativado={enviando} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: espaco.lg,
    gap: espaco.md,
  },
  mascote: {
    alignItems: 'center',
    gap: espaco.xs,
  },
  titulo: {
    ...tipografia.headlineLg,
    color: cores.onSurface,
  },
  resumo: {
    gap: espaco.xs,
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

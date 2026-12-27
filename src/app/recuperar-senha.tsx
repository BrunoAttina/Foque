import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BalaoFala } from '../components/BalaoFala';
import { Botao } from '../components/Botao';
import { Campo } from '../components/Campo';
import { Mascote } from '../components/Mascote';
import { CODIGO_MAXIMO, normalizarCodigo, validarCodigo, validarEmail, validarSenha } from '../domain/usuario';
import {
  abandonarRecuperacao,
  confirmarCodigoDeRecuperacao,
  definirNovaSenha,
  enviarCodigoDeRecuperacao,
  ErroAuth,
} from '../services/auth';
import { useAuth } from '../store/auth';
import { cores, espaco, tipografia } from '../theme';

type Etapa = 'email' | 'codigo' | 'senha';

/** Espera entre dois envios do código. O Supabase recusa pedidos mais próximos que isso. */
const ESPERA_REENVIO_S = 60;

const TEXTOS: Record<Etapa, { fala: string; titulo: string; texto: string; botao: string; enviando: string }> = {
  email: {
    fala: 'Esqueceu a senha? Acontece com as melhores focas. 🦭',
    titulo: 'Esqueci minha senha',
    texto: 'Informe o e-mail da sua conta. Vamos enviar um código para você criar uma senha nova.',
    botao: 'Enviar código',
    enviando: 'Enviando…',
  },
  codigo: {
    fala: 'Mandei o código. Dá uma olhada no spam também, tá? 👀',
    titulo: 'Digite o código',
    texto: '',
    botao: 'Continuar',
    enviando: 'Conferindo…',
  },
  senha: {
    fala: 'É você mesmo! Agora escolhe uma senha que dê para lembrar. 🐟',
    titulo: 'Crie uma senha nova',
    texto: 'Depois de salvar, você já entra na sua conta.',
    botao: 'Salvar e entrar',
    enviando: 'Salvando…',
  },
};

// O código do e-mail já abre uma sessão no Supabase. Enquanto a senha nova não é salva,
// useAuth.recuperandoSenha segura o layout raiz para ele não levar ao app antes da hora.
export default function TelaRecuperarSenha() {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);
  const concluiu = useRef(false);

  // Conta os segundos até poder pedir outro código.
  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  // Saiu da tela com o código aceito, mas sem salvar a senha: não deixa a conta aberta.
  useEffect(
    () => () => {
      if (!concluiu.current && useAuth.getState().recuperandoSenha) {
        void abandonarRecuperacao().finally(() => useAuth.setState({ recuperandoSenha: false }));
      }
    },
    [],
  );

  async function executar(acao: () => Promise<void>) {
    setErro(null);
    setEnviando(true);
    try {
      await acao();
    } catch (e) {
      setErro(e instanceof ErroAuth ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  async function enviarCodigo() {
    const erroEmail = validarEmail(email);
    if (erroEmail) {
      setErro(erroEmail);
      return;
    }
    await executar(async () => {
      await enviarCodigoDeRecuperacao(email);
      setCodigo('');
      setEspera(ESPERA_REENVIO_S);
      setEtapa('codigo');
    });
  }

  async function conferirCodigo() {
    const erroCodigo = validarCodigo(codigo);
    if (erroCodigo) {
      setErro(erroCodigo);
      return;
    }
    await executar(async () => {
      // Antes de conferir: a sessão abre assim que o código é aceito.
      useAuth.setState({ recuperandoSenha: true });
      try {
        await confirmarCodigoDeRecuperacao(email, codigo);
      } catch (e) {
        useAuth.setState({ recuperandoSenha: false });
        throw e;
      }
      setEtapa('senha');
    });
  }

  async function salvarSenha() {
    const erroSenha = validarSenha(senha);
    if (erroSenha) {
      setErro(erroSenha);
      return;
    }
    await executar(async () => {
      await definirNovaSenha(senha);
      concluiu.current = true;
      // Libera o layout raiz, que leva para o app.
      useAuth.setState({ recuperandoSenha: false });
    });
  }

  const textos = TEXTOS[etapa];
  const enviar = etapa === 'email' ? enviarCodigo : etapa === 'codigo' ? conferirCodigo : salvarSenha;

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView style={styles.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <View style={styles.mascote}>
            <BalaoFala texto={textos.fala} />
            <Mascote tamanho={110} estado="acenando" />
          </View>

          <View>
            <Text style={styles.titulo}>{textos.titulo}</Text>
            <Text style={styles.texto}>
              {etapa === 'codigo'
                ? `Se existir uma conta com ${email.trim()}, o código chega em alguns minutos.`
                : textos.texto}
            </Text>
          </View>

          {etapa === 'email' ? (
            <Campo
              key="email"
              rotulo="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              onSubmitEditing={enviar}
            />
          ) : null}
          {etapa === 'codigo' ? (
            <Campo
              key="codigo"
              rotulo="Código"
              value={codigo}
              onChangeText={(texto) => setCodigo(normalizarCodigo(texto))}
              placeholder="Código do e-mail"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={CODIGO_MAXIMO}
              autoFocus
              onSubmitEditing={enviar}
            />
          ) : null}
          {etapa === 'senha' ? (
            <Campo
              key="senha"
              rotulo="Senha nova"
              value={senha}
              onChangeText={setSenha}
              placeholder="Pelo menos 8 caracteres"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              autoFocus
              onSubmitEditing={enviar}
            />
          ) : null}

          {erro ? <Text style={styles.erro}>{erro}</Text> : null}

          <Botao
            titulo={enviando ? textos.enviando : textos.botao}
            icone={etapa === 'email' ? 'mail-outline' : etapa === 'codigo' ? 'check' : 'lock-outline'}
            onPress={enviar}
            desativado={enviando}
          />
          {etapa === 'codigo' ? (
            <Botao
              titulo={espera > 0 ? `Enviar outro código em ${espera} s` : 'Enviar outro código'}
              variante="secundario"
              onPress={enviarCodigo}
              desativado={enviando || espera > 0}
            />
          ) : null}
          <Botao
            titulo="Voltar para o login"
            variante="secundario"
            onPress={() => router.replace('/entrar')}
            desativado={enviando}
          />
        </ScrollView>
      </KeyboardAvoidingView>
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
  texto: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
  },
  erro: {
    ...tipografia.bodySm,
    color: cores.error,
  },
});

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../../components/Avatar';
import { Botao } from '../../../components/Botao';
import { CartaoFocandoAgora } from '../../../components/CartaoFocandoAgora';
import { CartaoNivel } from '../../../components/CartaoNivel';
import { ResumoConquistas } from '../../../components/ResumoConquistas';
import { useAgora } from '../../../components/useAgora';
import { focoEstaAtivo } from '../../../domain/focoAtivo';
import { tituloDoNivel } from '../../../domain/niveis';
import { nivelPorPontos } from '../../../domain/pontos';
import {
  buscarRelacoes,
  cancelarPedido,
  desfazerAmizade,
  ErroAmizade,
  pedirAmizade,
  type Relacao,
  responderAmizade,
  SEM_RELACAO,
} from '../../../services/amizades';
import { buscarFocoAtivo, type FocoAtivo } from '../../../services/focoAtivo';
import { bloquearPessoa, ErroModeracao } from '../../../services/moderacao';
import { buscarNiveis, buscarPessoaPorUsername, buscarPontos, ErroSocial, type Pessoa } from '../../../services/social';
import { useAmizades } from '../../../store/amizades';
import { useAuth } from '../../../store/auth';
import { cartao, cores, espaco, tipografia } from '../../../theme';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; pessoa: Pessoa; relacao: Relacao; pontos: number | null; nivel: number | null };

/** De quanto em quanto tempo o cartão "Focando agora" recarrega com a tela aberta. */
const RECARGA_FOCO_MS = 30_000;

/** Busca a pessoa, a relação de amizade, os pontos (visíveis só para amigos) e o nível (público). */
async function buscarEstado(meuId: string, username: string): Promise<Estado> {
  try {
    const pessoa = await buscarPessoaPorUsername(username);
    if (!pessoa) return { tipo: 'nao-encontrado' };
    const [relacoes, pontos] = await Promise.all([
      pessoa.id === meuId ? Promise.resolve(new Map<string, Relacao>()) : buscarRelacoes(meuId),
      buscarPontos(pessoa.id),
    ]);
    // Sem os pontos (vocês não são amigos), busca só o nível.
    const nivel = pontos !== null ? nivelPorPontos(pontos) : ((await buscarNiveis([pessoa.id]))[pessoa.id] ?? null);
    return { tipo: 'pronto', pessoa, relacao: relacoes.get(pessoa.id) ?? SEM_RELACAO, pontos, nivel };
  } catch (e) {
    const mensagem = e instanceof ErroSocial || e instanceof ErroAmizade ? e.message : 'Algo deu errado.';
    return { tipo: 'erro', mensagem };
  }
}

export default function TelaUsuario() {
  const router = useRouter();
  const { username } = useLocalSearchParams<{ username: string }>();
  const meuId = useAuth((s) => s.session?.user.id);
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [salvando, setSalvando] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const atualizarNotificacoes = useAmizades((s) => s.atualizar);

  const carregar = useCallback(async () => {
    if (!meuId || !username) return;
    setEstado(await buscarEstado(meuId, username));
  }, [meuId, username]);

  useEffect(() => {
    if (!meuId || !username) return;
    let ativo = true;
    buscarEstado(meuId, username).then((novo) => {
      if (ativo) setEstado(novo);
    });
    return () => {
      ativo = false;
    };
  }, [meuId, username]);

  // Status "focando agora" da pessoa. Vem null se ela não está focando ou se vocês não são amigos.
  const [foco, setFoco] = useState<FocoAtivo | null>(null);
  const pessoaId = estado.tipo === 'pronto' ? estado.pessoa.id : null;
  const podeVerFoco = estado.tipo === 'pronto' && (estado.relacao.tipo === 'amigos' || estado.pessoa.id === meuId);

  // Busca depois de carregar a pessoa e a cada 30 s com a tela aberta.
  // Também roda de novo ao virar amigo ou desfazer a amizade (o RLS muda a resposta).
  useFocusEffect(
    useCallback(() => {
      if (!pessoaId || !podeVerFoco) return;
      let ativo = true;
      const buscar = () => {
        buscarFocoAtivo(pessoaId).then(
          (novo) => {
            if (ativo) setFoco(novo);
          },
          () => {
            // Falhou: o resto do perfil segue normal. Um cartão já visível vence pelo relógio.
          },
        );
      };
      buscar();
      const intervalo = setInterval(buscar, RECARGA_FOCO_MS);
      return () => {
        ativo = false;
        clearInterval(intervalo);
      };
    }, [pessoaId, podeVerFoco]),
  );

  // Só vale o foco da pessoa desta tela, se forem amigos, e que ainda não venceu.
  const focoDaPessoa = foco !== null && podeVerFoco && foco.userId === pessoaId ? foco : null;
  const agora = useAgora(focoDaPessoa !== null);
  const focoVisivel = focoDaPessoa && focoEstaAtivo(focoDaPessoa, agora) ? focoDaPessoa : null;

  /** Executa uma ação de amizade e recarrega (os pontos e o foco aparecem ou somem conforme o RLS). */
  async function agir(acao: () => Promise<unknown>) {
    setSalvando(true);
    try {
      await acao();
      setErroAcao(null);
      await carregar();
      atualizarNotificacoes();
    } catch (e) {
      setErroAcao(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    } finally {
      setSalvando(false);
    }
  }

  function confirmarDesfazer(pessoa: Pessoa) {
    Alert.alert(
      'Desfazer amizade?',
      `Você e @${pessoa.username} deixam de ver os pontos e o foco um do outro.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Desfazer', style: 'destructive', onPress: () => agir(() => desfazerAmizade(pessoa.id)) },
      ],
    );
  }

  async function bloquear(pessoa: Pessoa) {
    setSalvando(true);
    try {
      await bloquearPessoa(pessoa.id);
      atualizarNotificacoes();
      // O perfil não aparece mais para quem bloqueou.
      router.back();
    } catch (e) {
      setErroAcao(e instanceof ErroModeracao ? e.message : 'Algo deu errado.');
      setSalvando(false);
    }
  }

  function confirmarBloqueio(pessoa: Pessoa) {
    Alert.alert(
      `Bloquear @${pessoa.username}?`,
      'Vocês deixam de ser amigos e um não vê mais o outro. A pessoa não é avisada. Para desbloquear, vá em Perfil > Pessoas bloqueadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Bloquear', style: 'destructive', onPress: () => void bloquear(pessoa) },
      ],
    );
  }

  /** Botões conforme a relação de amizade com a pessoa. */
  function botoesDeAmizade(pessoa: Pessoa, relacao: Relacao) {
    if (salvando) return <Botao titulo="Aguarde…" variante="secundario" onPress={() => undefined} desativado />;
    switch (relacao.tipo) {
      case 'amigos':
        return (
          <View style={styles.amigos}>
            <View style={styles.seloAmigos}>
              <MaterialIcons name="check-circle" size={20} color={cores.secondary} />
              <Text style={styles.textoAmigos}>Vocês são amigos</Text>
            </View>
            <Botao
              titulo="Desfazer amizade"
              icone="person-remove"
              variante="secundario"
              onPress={() => confirmarDesfazer(pessoa)}
            />
          </View>
        );
      case 'enviado':
        return (
          <View style={styles.amigos}>
            <Text style={styles.textoPedido}>Pedido de amizade enviado. Esperando @{pessoa.username} responder.</Text>
            <Botao
              titulo="Cancelar pedido"
              icone="close"
              variante="secundario"
              onPress={() => agir(() => cancelarPedido(relacao.pedidoId))}
            />
          </View>
        );
      case 'recebido':
        return (
          <View style={styles.amigos}>
            <Text style={styles.textoPedido}>@{pessoa.username} quer ser seu amigo.</Text>
            <View style={styles.botoes}>
              <View style={styles.botao}>
                <Botao
                  titulo="Recusar"
                  variante="secundario"
                  onPress={() => agir(() => responderAmizade(relacao.pedidoId, false))}
                />
              </View>
              <View style={styles.botao}>
                <Botao
                  titulo="Aceitar"
                  icone="how-to-reg"
                  onPress={() => agir(() => responderAmizade(relacao.pedidoId, true))}
                />
              </View>
            </View>
          </View>
        );
      default:
        return <Botao titulo="Adicionar amigo" icone="person-add" onPress={() => agir(() => pedirAmizade(pessoa.id))} />;
    }
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: username ? `@${username}` : 'Perfil' }} />
      <ScrollView contentContainerStyle={styles.conteudo}>
        {estado.tipo === 'carregando' ? <ActivityIndicator color={cores.primary} /> : null}

        {estado.tipo === 'nao-encontrado' ? (
          <Text style={styles.texto}>Não encontramos @{username}. 🧊</Text>
        ) : null}

        {estado.tipo === 'erro' ? (
          <View style={styles.bloco}>
            <Text style={styles.erro}>{estado.mensagem}</Text>
            <Botao titulo="Tentar de novo" variante="secundario" onPress={carregar} />
          </View>
        ) : null}

        {estado.tipo === 'pronto' ? (
          <View style={styles.bloco}>
            <View style={styles.identidade}>
              <Avatar username={estado.pessoa.username} aparencia={estado.pessoa.aparencia} tamanho={96} />
              <Text style={styles.username}>@{estado.pessoa.username}</Text>
              {estado.nivel !== null ? (
                <Text style={styles.titulo}>
                  Nível {estado.nivel} · {tituloDoNivel(estado.nivel)}
                </Text>
              ) : null}
            </View>

            {focoVisivel ? <CartaoFocandoAgora foco={focoVisivel} agora={agora} /> : null}

            {estado.pontos !== null ? (
              <CartaoNivel pontos={estado.pontos} />
            ) : (
              <View style={[cartao, styles.bloqueado]}>
                <MaterialIcons name="lock" size={28} color={cores.primaryContainer} />
                <Text style={styles.textoBloqueado}>
                  Fique amigo de @{estado.pessoa.username} para ver os pontos de foco e o que está focando.
                </Text>
              </View>
            )}

            <ResumoConquistas
              userId={estado.pessoa.id}
              username={estado.pessoa.username}
              meu={estado.pessoa.id === meuId}
            />

            {erroAcao ? <Text style={styles.erro}>{erroAcao}</Text> : null}
            {estado.pessoa.id === meuId ? (
              <Botao titulo="Este é você · ver meu perfil" variante="secundario" onPress={() => router.push('/perfil')} />
            ) : (
              <>
                {botoesDeAmizade(estado.pessoa, estado.relacao)}
                <View style={styles.botoes}>
                  <View style={styles.botao}>
                    <Botao
                      titulo="Denunciar"
                      icone="flag"
                      variante="secundario"
                      onPress={() =>
                        router.push({
                          pathname: '/denunciar',
                          params: { id: estado.pessoa.id, username: estado.pessoa.username },
                        })
                      }
                      desativado={salvando}
                    />
                  </View>
                  <View style={styles.botao}>
                    <Botao
                      titulo="Bloquear"
                      icone="block"
                      variante="perigo"
                      onPress={() => confirmarBloqueio(estado.pessoa)}
                      desativado={salvando}
                    />
                  </View>
                </View>
              </>
            )}
          </View>
        ) : null}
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
    padding: espaco.lg,
  },
  bloco: {
    gap: espaco.md,
  },
  identidade: {
    alignItems: 'center',
    gap: espaco.xs,
  },
  username: {
    ...tipografia.headlineLg,
    color: cores.primary,
  },
  titulo: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bloqueado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + 4,
  },
  textoBloqueado: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    flex: 1,
  },
  amigos: {
    gap: espaco.sm,
  },
  seloAmigos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.xs,
  },
  textoAmigos: {
    ...tipografia.labelLg,
    color: cores.secondary,
  },
  textoPedido: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  botoes: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  botao: {
    flex: 1,
  },
  texto: {
    ...tipografia.bodyLg,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  erro: {
    ...tipografia.bodyMd,
    color: cores.error,
    textAlign: 'center',
  },
});

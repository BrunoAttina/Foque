import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { Botao } from '../../components/Botao';
import { LinhaPessoa } from '../../components/LinhaPessoa';
import { tituloDoNivel } from '../../domain/niveis';
import {
  ErroAmizade,
  listarNotificacoes,
  marcarRespostasVistas,
  type PedidoRecebido,
  responderAmizade,
  type RespostaDePedido,
} from '../../services/amizades';
import { buscarNiveis } from '../../services/social';
import { useAmizades } from '../../store/amizades';
import { useAuth } from '../../store/auth';
import { cartao, cores, espaco, raio, rotuloSecao, tipografia } from '../../theme';

/** "12 de nov." */
function dataCurta(iso: string): string {
  const meses = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  const d = new Date(iso);
  return `${d.getDate()} de ${meses[d.getMonth()]}`;
}

/** Notificações de amizade: pedidos recebidos (aceitar ou recusar) e respostas aos pedidos enviados. */
export default function TelaNotificacoes() {
  const router = useRouter();
  const meuId = useAuth((s) => s.session?.user.id);
  const atualizarNotificacoes = useAmizades((s) => s.atualizar);

  const [recebidos, setRecebidos] = useState<PedidoRecebido[] | null>(null);
  const [respostas, setRespostas] = useState<RespostaDePedido[]>([]);
  const [niveis, setNiveis] = useState<Record<string, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  // Pedido com uma resposta em andamento.
  const [respondendo, setRespondendo] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!meuId) return;
    try {
      const dados = await listarNotificacoes(meuId);
      setRecebidos(dados.recebidos);
      setRespostas(dados.respostas);
      setErro(null);
      setNiveis(await buscarNiveis(dados.recebidos.map((p) => p.pessoa.id)));
      // Ao abrir, as respostas novas ficam vistas (saem do número do sino).
      if (dados.respostas.some((r) => !r.vista)) {
        await marcarRespostasVistas();
      }
      atualizarNotificacoes();
    } catch (e) {
      setErro(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    }
  }, [meuId, atualizarNotificacoes]);

  useEffect(() => {
    if (!meuId) return;
    let ativo = true;
    (async () => {
      try {
        const dados = await listarNotificacoes(meuId);
        if (!ativo) return;
        setRecebidos(dados.recebidos);
        setRespostas(dados.respostas);
        const nv = await buscarNiveis(dados.recebidos.map((p) => p.pessoa.id));
        if (ativo) setNiveis(nv);
        if (dados.respostas.some((r) => !r.vista)) await marcarRespostasVistas();
        atualizarNotificacoes();
      } catch (e) {
        if (ativo) setErro(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
      }
    })();
    return () => {
      ativo = false;
    };
  }, [meuId, atualizarNotificacoes]);

  async function responder(pedido: PedidoRecebido, aceitar: boolean) {
    setRespondendo(pedido.pedidoId);
    try {
      await responderAmizade(pedido.pedidoId, aceitar);
      setRecebidos((lista) => (lista ?? []).filter((p) => p.pedidoId !== pedido.pedidoId));
      setErro(null);
      atualizarNotificacoes();
    } catch (e) {
      setErro(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    } finally {
      setRespondendo(null);
    }
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {erro ? (
          <View style={styles.secao}>
            <Text style={styles.erro}>{erro}</Text>
            <Botao titulo="Tentar de novo" variante="secundario" onPress={carregar} />
          </View>
        ) : null}

        <View style={styles.secao}>
          <Text style={rotuloSecao}>Pedidos recebidos{recebidos ? ` (${recebidos.length})` : ''}</Text>
          {recebidos === null && !erro ? <ActivityIndicator color={cores.primary} /> : null}
          {recebidos?.length === 0 ? <Text style={styles.vazio}>Nenhum pedido de amizade esperando resposta.</Text> : null}
          {recebidos?.map((pedido) => {
            const nivel = niveis[pedido.pessoa.id];
            const ocupado = respondendo === pedido.pedidoId;
            return (
              <View key={pedido.pedidoId} style={[cartao, styles.pedido]}>
                <View style={styles.linhaPedido}>
                  <Avatar username={pedido.pessoa.username} aparencia={pedido.pessoa.aparencia} tamanho={44} />
                  <View style={styles.textos}>
                    <Text
                      style={styles.username}
                      numberOfLines={1}
                      onPress={() => router.push(`/usuario/${pedido.pessoa.username}`)}
                    >
                      @{pedido.pessoa.username}
                    </Text>
                    <Text style={styles.detalhe}>
                      {nivel !== undefined ? `Nível ${nivel} · ${tituloDoNivel(nivel)} · ` : ''}
                      quer ser seu amigo
                    </Text>
                  </View>
                </View>
                <View style={styles.botoes}>
                  <View style={styles.botao}>
                    <Botao
                      titulo="Recusar"
                      variante="secundario"
                      onPress={() => responder(pedido, false)}
                      desativado={respondendo !== null}
                    />
                  </View>
                  <View style={styles.botao}>
                    <Botao
                      titulo={ocupado ? '…' : 'Aceitar'}
                      icone="how-to-reg"
                      onPress={() => responder(pedido, true)}
                      desativado={respondendo !== null}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.secao}>
          <Text style={rotuloSecao}>Respostas aos seus pedidos</Text>
          {recebidos !== null && respostas.length === 0 ? (
            <Text style={styles.vazio}>Quando alguém responder a um pedido seu, aparece aqui.</Text>
          ) : null}
          {respostas.map((r) => (
            <LinhaPessoa
              key={r.pedidoId}
              username={r.pessoa.username}
              aparencia={r.pessoa.aparencia}
              detalhe={`${r.aceito ? 'Aceitou' : 'Recusou'} seu pedido de amizade · ${dataCurta(r.respondidoEm)}`}
              onPress={() => router.push(`/usuario/${r.pessoa.username}`)}
              acao={
                <View style={[styles.selo, r.aceito ? styles.seloAceito : styles.seloRecusado]}>
                  <MaterialIcons
                    name={r.aceito ? 'check-circle' : 'cancel'}
                    size={16}
                    color={r.aceito ? cores.secondary : cores.tertiary}
                  />
                  <Text style={[styles.textoSelo, { color: r.aceito ? cores.secondary : cores.tertiary }]}>
                    {r.vista ? '' : 'Nova · '}
                    {r.aceito ? 'Aceito' : 'Recusado'}
                  </Text>
                </View>
              }
            />
          ))}
        </View>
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
    padding: espaco.margemMobile,
    paddingBottom: espaco.xl,
    gap: espaco.lg,
  },
  secao: {
    gap: espaco.sm,
  },
  erro: {
    ...tipografia.bodySm,
    color: cores.error,
  },
  vazio: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
  },
  pedido: {
    gap: espaco.sm + 4,
    padding: espaco.sm + 4,
  },
  linhaPedido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + 4,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  username: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
  },
  detalhe: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  botoes: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  botao: {
    flex: 1,
  },
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: raio.full,
    paddingHorizontal: espaco.sm,
    paddingVertical: 4,
  },
  seloAceito: {
    backgroundColor: '#d1fae5',
  },
  seloRecusado: {
    backgroundColor: cores.tertiaryFixed,
  },
  textoSelo: {
    ...tipografia.labelSm,
  },
});

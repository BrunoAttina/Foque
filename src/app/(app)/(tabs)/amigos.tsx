import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AreaComTeclado } from '../../../components/AreaComTeclado';
import { Botao } from '../../../components/Botao';
import { CabecalhoApp } from '../../../components/CabecalhoApp';
import { Campo } from '../../../components/Campo';
import { Chip } from '../../../components/Chip';
import { LinhaFocando } from '../../../components/LinhaFocando';
import { LinhaPessoa } from '../../../components/LinhaPessoa';
import { SinoNotificacoes } from '../../../components/SinoNotificacoes';
import { useAgora } from '../../../components/useAgora';
import { focoEstaAtivo } from '../../../domain/focoAtivo';
import { mensagens, pts } from '../../../domain/mensagens';
import { tituloDoNivel } from '../../../domain/niveis';
import { nivelPorPontos } from '../../../domain/pontos';
import { normalizarUsername } from '../../../domain/usuario';
import {
  buscarRelacoes,
  ErroAmizade,
  listarAmigos,
  pedirAmizade,
  type Relacao,
  responderAmizade,
  SEM_RELACAO,
} from '../../../services/amizades';
import { type FocoAtivo, listarFocandoAgora } from '../../../services/focoAtivo';
import { buscarNiveis, buscarPessoas, ErroSocial, type Pessoa, type PessoaComProgresso } from '../../../services/social';
import { useAmizades } from '../../../store/amizades';
import { useAuth } from '../../../store/auth';
import { cartao, cores, espaco, rotuloSecao, tipografia } from '../../../theme';

/** De quanto em quanto tempo a seção "Focando agora" recarrega com a aba aberta. */
const RECARGA_FOCANDO_MS = 30_000;

export default function TelaAmigos() {
  const router = useRouter();
  const meuId = useAuth((s) => s.session?.user.id);
  const notificacoes = useAmizades((s) => s.notificacoes);
  const atualizarNotificacoes = useAmizades((s) => s.atualizar);

  // null: ainda não carregou.
  const [amigos, setAmigos] = useState<PessoaComProgresso[] | null>(null);
  const [relacoes, setRelacoes] = useState<Map<string, Relacao>>(new Map());
  const [erroLista, setErroLista] = useState<string | null>(null);
  // Nível de quem não é amigo (resultados da busca), por id. O nível é público.
  const [niveis, setNiveis] = useState<Record<string, number>>({});

  const [focando, setFocando] = useState<FocoAtivo[] | null>(null);
  const [erroFocando, setErroFocando] = useState(false);

  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<Pessoa[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  // Pessoa com uma ação em andamento (adicionar ou aceitar).
  const [ocupadoCom, setOcupadoCom] = useState<string | null>(null);

  const carregarAmigos = useCallback(async () => {
    if (!meuId) return;
    try {
      const [lista, rel] = await Promise.all([listarAmigos(meuId), buscarRelacoes(meuId)]);
      // Do maior para o menor número de pontos.
      setAmigos(lista.sort((a, b) => b.pontosTotais - a.pontosTotais));
      setRelacoes(rel);
      setErroLista(null);
    } catch (e) {
      setErroLista(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    }
  }, [meuId]);

  // Recarrega ao voltar para a aba (ex.: depois de aceitar um pedido nas notificações).
  useFocusEffect(
    useCallback(() => {
      carregarAmigos();
      atualizarNotificacoes();
    }, [carregarAmigos, atualizarNotificacoes]),
  );

  const carregarFocando = useCallback(async () => {
    try {
      setFocando(await listarFocandoAgora());
      setErroFocando(false);
    } catch {
      // Não derruba a tela: mantém a última lista (os focos vencem sozinhos pelo relógio).
      setErroFocando(true);
    }
  }, []);

  // "Focando agora": carrega ao abrir a aba e a cada 30 s enquanto ela está aberta.
  useFocusEffect(
    useCallback(() => {
      if (!meuId) return;
      carregarFocando();
      const intervalo = setInterval(carregarFocando, RECARGA_FOCANDO_MS);
      return () => clearInterval(intervalo);
    }, [meuId, carregarFocando]),
  );

  // Um relógio só para a tela toda; parado quando não há ninguém focando.
  const agora = useAgora((focando?.length ?? 0) > 0);
  const focandoAgora = useMemo(
    () => (focando ?? []).filter((foco) => focoEstaAtivo(foco, agora)),
    [focando, agora],
  );
  const idsFocando = useMemo(() => new Set(focandoAgora.map((foco) => foco.userId)), [focandoAgora]);

  function mudarTermo(texto: string) {
    const novo = normalizarUsername(texto);
    setTermo(novo);
    if (novo.length === 0) {
      setResultados([]);
      setErroBusca(null);
    }
  }

  // Busca 300 ms depois que a pessoa para de digitar, e de novo ao voltar para a aba
  // (ex.: depois de bloquear alguém no perfil).
  useFocusEffect(
    useCallback(() => {
      if (!meuId || termo.length === 0) return;
      let cancelado = false;
      const espera = setTimeout(async () => {
        setBuscando(true);
        try {
          const pessoas = await buscarPessoas(termo, meuId);
          const novos = await buscarNiveis(pessoas.map((p) => p.id));
          if (!cancelado) {
            setResultados(pessoas);
            setNiveis((atual) => ({ ...atual, ...novos }));
            setErroBusca(null);
          }
        } catch (e) {
          if (!cancelado) setErroBusca(e instanceof ErroSocial ? e.message : 'Algo deu errado.');
        } finally {
          if (!cancelado) setBuscando(false);
        }
      }, 300);
      return () => {
        cancelado = true;
        clearTimeout(espera);
      };
    }, [termo, meuId]),
  );

  // Nível de qualquer pessoa da tela: pelos pontos dos amigos ou pelo nível público.
  const nivelDe = useMemo(() => {
    const porId = new Map<string, number>(Object.entries(niveis));
    for (const p of amigos ?? []) porId.set(p.id, nivelPorPontos(p.pontosTotais));
    return (id: string) => porId.get(id);
  }, [niveis, amigos]);
  const textoNivel = (id: string) => {
    const nivel = nivelDe(id);
    return nivel === undefined ? undefined : `Nível ${nivel} · ${tituloDoNivel(nivel)}`;
  };

  async function adicionar(pessoa: Pessoa) {
    setOcupadoCom(pessoa.id);
    try {
      await pedirAmizade(pessoa.id);
      await carregarAmigos();
      // Se a outra pessoa já tinha pedido, viraram amigos: o foco dela pode aparecer.
      carregarFocando();
      atualizarNotificacoes();
      setErroBusca(null);
    } catch (e) {
      setErroBusca(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    } finally {
      setOcupadoCom(null);
    }
  }

  async function aceitar(pessoa: Pessoa, pedidoId: string) {
    setOcupadoCom(pessoa.id);
    try {
      await responderAmizade(pedidoId, true);
      await carregarAmigos();
      carregarFocando();
      atualizarNotificacoes();
      setErroBusca(null);
    } catch (e) {
      setErroBusca(e instanceof ErroAmizade ? e.message : 'Algo deu errado.');
    } finally {
      setOcupadoCom(null);
    }
  }

  /** Botão ou selo de cada resultado da busca, conforme a relação. */
  function acaoDaBusca(pessoa: Pessoa) {
    const relacao = relacoes.get(pessoa.id) ?? SEM_RELACAO;
    const ocupado = ocupadoCom === pessoa.id;
    switch (relacao.tipo) {
      case 'amigos':
        return <Chip icone="check-circle" corIcone={cores.secondary} texto="Amigos" />;
      case 'enviado':
        return <Chip icone="schedule" corIcone={cores.outline} texto="Pedido enviado" />;
      case 'recebido':
        return (
          <Botao
            titulo={ocupado ? '…' : 'Aceitar'}
            icone="how-to-reg"
            onPress={() => aceitar(pessoa, relacao.pedidoId)}
            desativado={ocupadoCom !== null}
          />
        );
      default:
        return (
          <Botao
            titulo={ocupado ? '…' : 'Adicionar'}
            icone="person-add"
            onPress={() => adicionar(pessoa)}
            desativado={ocupadoCom !== null}
          />
        );
    }
  }

  return (
    <AreaComTeclado>
      <CabecalhoApp />
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <View style={styles.topo}>
          <View style={styles.textosTopo}>
            <Text style={styles.titulo}>Amigos 🦭</Text>
            <Text style={styles.subtitulo}>Adicione seus amigos e acompanhe o foque deles.</Text>
          </View>
          <SinoNotificacoes quantidade={notificacoes} onPress={() => router.push('/notificacoes')} />
        </View>

        {/* Amigos que estão focando agora */}
        <View style={styles.secao}>
          <Text style={rotuloSecao}>
            Focando agora{focandoAgora.length > 0 ? ` (${focandoAgora.length})` : ''}
          </Text>
          {focando === null && !erroFocando ? <ActivityIndicator color={cores.primary} /> : null}
          {focando === null && erroFocando ? <Text style={styles.vazio}>{mensagens.erroFocando}</Text> : null}
          {focando !== null && focandoAgora.length === 0 ? (
            <Text style={styles.vazio}>{mensagens.ninguemFocando}</Text>
          ) : null}
          {focandoAgora.map((foco) => (
            <LinhaFocando
              key={foco.userId}
              foco={foco}
              agora={agora}
              nivel={nivelDe(foco.userId)}
              onPress={() => router.push(`/usuario/${foco.username}`)}
            />
          ))}
        </View>

        {/* Encontrar amigos */}
        <View style={styles.secao}>
          <Campo
            rotulo="Encontrar amigos"
            prefixo="@"
            value={termo}
            onChangeText={mudarTermo}
            placeholder="nome.de.usuario"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
          />
          {buscando ? <ActivityIndicator color={cores.primary} /> : null}
          {erroBusca ? <Text style={styles.erro}>{erroBusca}</Text> : null}

          {termo && !buscando && !erroBusca && resultados.length === 0 ? (
            <Text style={styles.vazio}>Nenhuma foca encontrada com @{termo}. 🧊</Text>
          ) : null}

          {resultados.map((pessoa) => (
            <LinhaPessoa
              key={pessoa.id}
              username={pessoa.username}
              aparencia={pessoa.aparencia}
              detalhe={textoNivel(pessoa.id)}
              onPress={() => router.push(`/usuario/${pessoa.username}`)}
              acao={acaoDaBusca(pessoa)}
            />
          ))}
        </View>

        {/* Lista de amigos */}
        <View style={styles.secao}>
          <Text style={rotuloSecao}>Amigos{amigos ? ` (${amigos.length})` : ''}</Text>
          {erroLista ? (
            <View style={styles.secao}>
              <Text style={styles.erro}>{erroLista}</Text>
              <Botao titulo="Tentar de novo" variante="secundario" onPress={carregarAmigos} />
            </View>
          ) : null}
          {amigos === null && !erroLista ? <ActivityIndicator color={cores.primary} /> : null}
          {amigos?.length === 0 ? (
            <View style={cartao}>
              <Text style={styles.textoConvite}>
                Você ainda não tem amigos no Foque. Procure pelo @ aqui em cima e envie um pedido! 🦭
              </Text>
            </View>
          ) : null}
          {amigos?.map((pessoa) => {
            const nivel = nivelPorPontos(pessoa.pontosTotais);
            return (
              <LinhaPessoa
                key={pessoa.id}
                username={pessoa.username}
                aparencia={pessoa.aparencia}
                detalhe={`Nível ${nivel} · ${tituloDoNivel(nivel)}`}
                destaque={pts(pessoa.pontosTotais)}
                focando={idsFocando.has(pessoa.id)}
                onPress={() => router.push(`/usuario/${pessoa.username}`)}
              />
            );
          })}
        </View>
      </ScrollView>
    </AreaComTeclado>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    padding: espaco.margemMobile,
    gap: espaco.lg,
    paddingBottom: espaco.xl,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  textosTopo: {
    flex: 1,
  },
  titulo: {
    ...tipografia.headlineLg,
    color: cores.onSurface,
  },
  subtitulo: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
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
    textAlign: 'center',
  },
  textoConvite: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
});

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BalaoFala } from '../../components/BalaoFala';
import { AvisoPonto } from '../../components/banquisa/AvisoPonto';
import { CenaBanquisa, PROPORCAO_CENA } from '../../components/banquisa/CenaBanquisa';
import { ListaPontos } from '../../components/banquisa/ListaPontos';
import { useCenaBanquisa } from '../../components/banquisa/useCenaBanquisa';
import { Botao } from '../../components/Botao';
import { Mascote } from '../../components/Mascote';
import { RelogioCircular } from '../../components/RelogioCircular';
import { cancelarContagem, estadoTela, prepararContagem } from '../../../modules/foco-tela';
import { decidirRetorno, inicioDoBloqueio } from '../../domain/bloqueio';
import { falas, pts } from '../../domain/mensagens';
import { nivelPorPontos } from '../../domain/pontos';
import { emojiDaTarefa } from '../../domain/tarefas';
import { registrarSessaoFinalizada } from '../../services/sincronizacao';
import { useAparenciaAtual } from '../../store/aparencia';
import { useAuth } from '../../store/auth';
import { useAvisos } from '../../store/avisos';
import { useBanquisa } from '../../store/banquisa';
import { useSessao } from '../../store/sessao';
import { cores, espaco, fontes, raio, tipografia } from '../../theme';

// Tamanhos do círculo do cronômetro e do mascote (quando a banquisa está escondida).
const RELOGIO_MAX = 176;
const RELOGIO_MIN = 120;
const MASCOTE = 160;
/** Janelas mais baixas que isso usam vãos menores. */
const ALTURA_COMPACTA = 700;

/** Diâmetro do cronômetro: cerca de um quarto da altura da janela, entre o mínimo e o máximo. */
function tamanhoDoRelogio(alturaJanela: number) {
  return Math.min(RELOGIO_MAX, Math.max(RELOGIO_MIN, Math.round(alturaJanela * 0.23)));
}

/** Evita abrir a confirmação duas vezes (ex.: dois toques no voltar). */
let perguntandoDesistencia = false;

/** Pergunta antes de desistir: "Desistir" encerra a sessão sem pontos; "Continuar focando" fecha. */
function confirmarDesistencia(desistir: () => void) {
  if (perguntandoDesistencia) return;
  perguntandoDesistencia = true;
  const fechar = () => {
    perguntandoDesistencia = false;
  };
  Alert.alert(
    'Desistir do foco?',
    'Se desistir agora, você perde o foco e não ganha pontos.',
    [
      { text: 'Continuar focando', style: 'cancel', onPress: fechar },
      {
        text: 'Desistir',
        style: 'destructive',
        onPress: () => {
          fechar();
          desistir();
        },
      },
    ],
    { cancelable: true, onDismiss: fechar },
  );
}

function formatarTempo(ms: number) {
  const totalSegundos = Math.ceil(ms / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

export default function TelaSessao() {
  const router = useRouter();
  const status = useSessao((s) => s.status);
  const tarefa = useSessao((s) => s.tarefa);
  const endAt = useSessao((s) => s.endAt);
  const concluir = useSessao((s) => s.concluir);
  const cancelar = useSessao((s) => s.cancelar);

  const [agora, setAgora] = useState(() => Date.now());
  const [fala] = useState(() => falas.duranteSessao());
  const [falaSozinha] = useState(() => falas.banquisaVazia());

  // Banquisa do Foco: amigos focando, reações recebidas e a escolha de esconder a cena.
  const banquisa = useCenaBanquisa();
  const recolhida = useBanquisa((s) => s.recolhida);
  const alternarBanquisa = useBanquisa((s) => s.alternar);
  const aparencia = useAparenciaAtual();
  const meuNivel = nivelPorPontos(useSessao((s) => s.pontosTotais));
  const pontosDeAmigos = useSessao((s) => s.pontosDeAmigos);

  const { height: alturaJanela, width: larguraJanela } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // Horário em que a tela foi bloqueada durante a sessão (null = não está bloqueada).
  const bloqueadoEm = useRef<number | null>(null);
  // O mesmo horário, guardado também depois da volta: ver inicioDoBloqueio.
  const ultimoBloqueio = useRef<number | null>(null);

  // Contagem na tela bloqueada: o módulo nativo a mostra quando a tela apagar.
  const comContagem = useAvisos((s) => s.contagem);
  useEffect(() => {
    if (status !== 'running' || endAt === null || !tarefa || !comContagem) return;
    prepararContagem({
      fim: endAt,
      tarefa: `${emojiDaTarefa(tarefa.nome)} ${tarefa.nome}`,
      pontos: `+${pts(tarefa.duracaoMinutos + pontosDeAmigos)} ao final`,
      aparencia,
    });
  }, [status, endAt, tarefa, comContagem, pontosDeAmigos, aparencia]);
  useEffect(() => cancelarContagem, []);

  // Bloquear a tela pode: o timer continua (ele usa o horário final, não um contador).
  // Sair do app (home, trocar de app) cancela a sessão e não dá pontos.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (estado) => {
      if (useSessao.getState().status !== 'running') return;
      const momento = Date.now();

      if (estado === 'active') {
        const inicioBloqueio = bloqueadoEm.current;
        if (inicioBloqueio === null) return;
        bloqueadoEm.current = null;
        const decisao = decidirRetorno({
          bloqueadoEm: inicioBloqueio,
          endAt: useSessao.getState().endAt ?? momento,
          desbloqueadoEm: estadoTela().desbloqueadoEm,
          agora: momento,
        });
        if (decisao === 'concluir') concluir();
        else if (decisao === 'cancelar') cancelar('saiu');
        return;
      }

      // Saindo do primeiro plano.
      if (bloqueadoEm.current !== null) return; // já registrado como bloqueio
      const tela = estadoTela();
      const bloqueio = inicioDoBloqueio(tela, momento, ultimoBloqueio.current);
      if (bloqueio !== null) {
        bloqueadoEm.current = bloqueio;
        ultimoBloqueio.current = bloqueio;
        return;
      }
      // Onde a detecção existe (Android), "inactive" é passageiro: decide no "background".
      if (tela.suportado && estado === 'inactive') return;
      cancelar('saiu');
    });
    return () => subscription.remove();
  }, [cancelar, concluir]);

  // O botão voltar do Android pergunta, como o "Desistir"; confirmando, encerra como desistência.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmarDesistencia(() => cancelar('desistiu'));
      return true;
    });
    return () => subscription.remove();
  }, [cancelar]);

  // Atualiza o relógio e conclui a sessão quando o tempo acaba.
  useEffect(() => {
    if (status !== 'running' || endAt === null) return;
    const intervalo = setInterval(() => {
      const momento = Date.now();
      setAgora(momento);
      // Depois de um bloqueio, quem decide é o retorno ao app (pode ter usado o celular).
      if (momento >= endAt && bloqueadoEm.current === null) concluir();
    }, 250);
    return () => clearInterval(intervalo);
  }, [status, endAt, concluir]);

  // Quando a sessão termina, de qualquer forma: grava na fila, envia e vai para o resultado.
  useEffect(() => {
    if (status !== 'done' && status !== 'cancelled') return;
    const s = useSessao.getState();
    const userId = useAuth.getState().session?.user.id;
    if (userId && s.sessaoId && s.tarefa && s.inicio !== null && s.fim !== null) {
      // Sem await: a tela de resultado aparece na hora; o envio segue em segundo plano.
      registrarSessaoFinalizada({
        id: s.sessaoId,
        userId,
        tarefa: s.tarefa.nome,
        duracaoMinutos: s.tarefa.duracaoMinutos,
        inicio: new Date(s.inicio).toISOString(),
        fim: new Date(s.fim).toISOString(),
        status: status === 'done' ? 'concluida' : 'cancelada',
      });
    }
    router.replace('/resultado');
  }, [status, router]);

  if (!tarefa) {
    return (
      <SafeAreaView style={[styles.tela, styles.semSessao]}>
        <Text style={styles.aviso}>Nenhuma sessão em andamento.</Text>
        <Botao titulo="Voltar" onPress={() => router.replace('/')} />
      </SafeAreaView>
    );
  }

  const totalMs = tarefa.duracaoMinutos * 60 * 1000;
  const restante = endAt !== null ? Math.max(0, endAt - agora) : 0;

  const compacta = alturaJanela < ALTURA_COMPACTA;
  const vao = compacta ? espaco.sm : espaco.md;
  const relogio = tamanhoDoRelogio(alturaJanela);
  const escala = relogio / RELOGIO_MAX;
  // Focos de 100 min ou mais mostram três dígitos ("108:00"), que precisam caber no anel.
  const tamanhoTempo = Math.round((tarefa.duracaoMinutos >= 100 ? 39 : 46) * escala);
  // A banquisa ocupa sempre a largura toda; se a tela não couber, ela rola.
  const larguraPalco = larguraJanela - 2 * espaco.lg;
  const alturaCena = Math.floor(larguraPalco / PROPORCAO_CENA);

  // Amigos na cena agora (sem contar quem está saindo) e os que não couberam.
  const amigosFocando =
    banquisa.cena.focas.filter((f) => !f.saida).length + banquisa.cena.foraDaCena;
  const sozinho = banquisa.cena.carregada && banquisa.cena.focas.length === 0 && banquisa.cena.foraDaCena === 0;
  const avisoAgora = banquisa.avisos[0] ?? null;

  return (
    <SafeAreaView style={styles.tela}>
      {/* Tudo rola junto: título, cronômetro, fala, banquisa, reações e, no fim, regras e "Desistir". */}
      <ScrollView
        style={styles.rolagem}
        contentContainerStyle={[styles.conteudo, { gap: vao, paddingVertical: compacta ? espaco.md : espaco.lg }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.missao}>
          <Text style={styles.emoji}>{emojiDaTarefa(tarefa.nome)}</Text>
          <Text style={styles.nomeMissao} numberOfLines={1}>
            {tarefa.nome}
          </Text>
        </View>

        {/* Cronômetro: o anel em volta enche conforme o tempo passa. */}
        <RelogioCircular tamanho={relogio} fracao={1 - restante / totalMs} espessura={escala < 0.85 ? 8 : 10}>
          <MaterialIcons name="ac-unit" size={escala < 0.85 ? 16 : 20} color={cores.primaryContainer} />
          <Text
            style={[styles.tempo, { fontSize: tamanhoTempo, lineHeight: Math.round(tamanhoTempo * 1.17) }]}
            accessibilityLabel={`Faltam ${formatarTempo(restante)}`}
          >
            {formatarTempo(restante)}
          </Text>
          <Text style={styles.recompensa}>+{pts(tarefa.duracaoMinutos + pontosDeAmigos)} ao final</Text>
        </RelogioCircular>

        <BalaoFala texto={!recolhida && sozinho ? falaSozinha : fala} />

        {/* A banquisa na largura toda, ou o mascote com ela escondida. */}
        {!recolhida && endAt !== null ? (
          <CenaBanquisa
            largura={larguraPalco}
            altura={alturaCena}
            cena={banquisa.cena}
            niveis={banquisa.niveis}
            agora={banquisa.agora}
            minha={{ aparencia, tarefa: tarefa.nome, fimPrevisto: endAt, nivel: meuNivel }}
            pontoRecebido={avisoAgora?.id ?? null}
            onRecolher={alternarBanquisa}
          />
        ) : (
          <>
            <Mascote tamanho={MASCOTE} estado="focando" />
            <Pressable
              onPress={alternarBanquisa}
              accessibilityRole="button"
              accessibilityLabel={`Mostrar a banquisa${amigosFocando > 0 ? `, ${amigosFocando} focando` : ''}`}
              style={({ pressed }) => [styles.mostrarBanquisa, pressed && { opacity: 0.6 }]}
            >
              <MaterialIcons name="visibility" size={16} color={cores.primary} />
              <Text style={styles.textoMostrar}>
                Ver a banquisa{amigosFocando > 0 ? ` · ${amigosFocando} focando` : ''}
              </Text>
            </Pressable>
          </>
        )}

        {/* Pontos de Foco que os amigos deram neste foco (valem se ele for concluído). */}
        <ListaPontos recebidos={banquisa.recebidos} agora={banquisa.agora} />

        {/* Empurra o rodapé para o fim da tela quando o conteúdo é curto. */}
        <View style={styles.espaco} />

        {/* No fim: regras à esquerda e "Desistir" à direita, numa linha só. */}
        <View style={styles.rodape}>
          <View style={styles.regras}>
            <View style={styles.regra}>
              <MaterialIcons name="check-circle" size={16} color={cores.mint} />
              <Text style={styles.textoRegra}>Pode bloquear a tela.</Text>
            </View>
            <View style={styles.regra}>
              <MaterialIcons name="warning" size={16} color={cores.tertiary} />
              <Text style={styles.textoRegra}>Não saia nem feche o app: você perde o foco.</Text>
            </View>
          </View>
          <View style={styles.desistir}>
            <Botao
              titulo="Desistir"
              icone="heart-broken"
              variante="secundario"
              onPress={() => confirmarDesistencia(() => cancelar('desistiu'))}
            />
          </View>
        </View>
      </ScrollView>

      {/* Aviso de Ponto de Foco recebido, por cima de tudo, no topo da tela. */}
      {avisoAgora ? (
        <View pointerEvents="none" style={[styles.camadaAviso, { top: insets.top + espaco.sm }]}>
          <AvisoPonto key={avisoAgora.id} username={avisoAgora.username} onFim={banquisa.dispensarAviso} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  aviso: {
    ...tipografia.bodyLg,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  missao: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: espaco.sm,
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.full,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    paddingHorizontal: espaco.sm + 4,
    paddingVertical: espaco.xs,
    maxWidth: '100%',
  },
  emoji: {
    fontSize: 14,
  },
  nomeMissao: {
    ...tipografia.labelLg,
    color: cores.primary,
    flexShrink: 1,
  },
  semSessao: {
    padding: espaco.lg,
    gap: espaco.md,
  },
  rolagem: {
    flex: 1,
  },
  conteudo: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: espaco.lg,
  },
  espaco: {
    flexGrow: 1,
  },
  camadaAviso: {
    position: 'absolute',
    left: espaco.lg,
    right: espaco.lg,
    alignItems: 'center',
    zIndex: 3000,
  },
  tempo: {
    fontFamily: fontes.outfitExtraBold,
    fontSize: 46,
    lineHeight: 54,
    letterSpacing: -0.9,
    color: cores.onSurface,
    fontVariant: ['tabular-nums'],
  },
  recompensa: {
    ...tipografia.labelMd,
    color: cores.secondary,
  },
  mostrarBanquisa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    borderRadius: raio.full,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    backgroundColor: cores.surfaceContainerLowest,
    paddingHorizontal: espaco.md,
    paddingVertical: 6,
  },
  textoMostrar: {
    ...tipografia.labelMd,
    color: cores.primary,
  },
  rodape: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
  },
  regras: {
    flex: 1,
    gap: espaco.xs,
  },
  regra: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaco.xs,
  },
  desistir: {
    flexShrink: 0,
  },
  textoRegra: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
    flexShrink: 1,
  },
});

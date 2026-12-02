import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BalaoFala } from '../../components/BalaoFala';
import { AvisoForca } from '../../components/banquisa/AvisoForca';
import { CenaBanquisa, PROPORCAO_CENA } from '../../components/banquisa/CenaBanquisa';
import { ALTURA_LISTA_FORCAS, ListaForcas } from '../../components/banquisa/ListaForcas';
import { useCenaBanquisa } from '../../components/banquisa/useCenaBanquisa';
import { Botao } from '../../components/Botao';
import { Mascote } from '../../components/Mascote';
import { RelogioCircular } from '../../components/RelogioCircular';
import { estadoTela } from '../../../modules/foco-tela';
import { decidirRetorno, foiBloqueio } from '../../domain/bloqueio';
import { falas, pts } from '../../domain/mensagens';
import { nivelPorPontos } from '../../domain/pontos';
import { emojiDaTarefa } from '../../domain/tarefas';
import { registrarSessaoFinalizada } from '../../services/sincronizacao';
import { useAparenciaAtual } from '../../store/aparencia';
import { useAuth } from '../../store/auth';
import { useBanquisa } from '../../store/banquisa';
import { useSessao } from '../../store/sessao';
import { cores, espaco, fontes, raio, tipografia } from '../../theme';

// Tamanhos do círculo do cronômetro e do mascote (quando a banquisa está escondida).
const RELOGIO_MAX = 176;
const RELOGIO_MIN = 120;
const MASCOTE_MAX = 160;
const MASCOTE_MIN = 56; // abaixo disso o mascote some
/** Abaixo desta altura a cena fica pequena demais: volta o mascote. */
const CENA_MIN = 110;
/** Janelas mais baixas que isso usam margens e vãos menores. */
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

  // Altura real do palco (mascote + relógio), medida no layout. Antes da primeira medida, uma estimativa.
  const { height: alturaJanela, width: larguraJanela } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [alturaPalco, setAlturaPalco] = useState<number | null>(null);

  // Horário em que a tela foi bloqueada durante a sessão (null = não está bloqueada).
  const bloqueadoEm = useRef<number | null>(null);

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
      if (foiBloqueio(tela, momento)) {
        bloqueadoEm.current = momento;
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
      <SafeAreaView style={styles.tela}>
        <Text style={styles.aviso}>Nenhuma sessão em andamento.</Text>
        <Botao titulo="Voltar" onPress={() => router.replace('/')} />
      </SafeAreaView>
    );
  }

  const totalMs = tarefa.duracaoMinutos * 60 * 1000;
  const restante = endAt !== null ? Math.max(0, endAt - agora) : 0;

  const compacta = alturaJanela < ALTURA_COMPACTA;
  const relogio = tamanhoDoRelogio(alturaJanela);
  const escala = relogio / RELOGIO_MAX;
  const tamanhoTempo = Math.round(46 * escala);
  // Estimativa do palco para o primeiro quadro: janela menos margens, título (~30), cronômetro,
  // balão de 3 linhas (111), lista de reações, rodapé numa linha (~56) e vãos. O onLayout do palco corrige em seguida.
  const vao = compacta ? espaco.sm : espaco.md;
  const estimativa =
    alturaJanela - insets.top - insets.bottom - (compacta ? 2 * espaco.md : 2 * espaco.lg) - 30 - relogio -
    111 - ALTURA_LISTA_FORCAS - 56 - 5 * vao;
  const larguraPalco = larguraJanela - 2 * espaco.lg;
  const alturaLivre = Math.max(0, alturaPalco ?? estimativa);
  // A cena ocupa a largura toda (ou menos, se faltar altura). Escondida ou sem espaço: o mascote.
  const alturaCena = Math.min(alturaLivre, Math.floor(larguraPalco / PROPORCAO_CENA));
  const mostrarCena = !recolhida && alturaCena >= CENA_MIN;
  const tamanhoMascote = mostrarCena ? 0 : Math.min(MASCOTE_MAX, alturaLivre);

  // Amigos na cena agora (sem contar quem está saindo) e os que não couberam.
  const amigosFocando =
    banquisa.cena.focas.filter((f) => !f.saida).length + banquisa.cena.foraDaCena;
  const sozinho = banquisa.cena.carregada && banquisa.cena.focas.length === 0 && banquisa.cena.foraDaCena === 0;
  const forcaAgora = banquisa.forcas[0] ?? null;

  return (
    <SafeAreaView style={[styles.tela, compacta && styles.telaCompacta]}>
      <View style={styles.missao}>
        <Text style={styles.emoji}>{emojiDaTarefa(tarefa.nome)}</Text>
        <Text style={styles.nomeMissao} numberOfLines={1}>
          {tarefa.nome}
        </Text>
      </View>

      {/* Cronômetro: o anel em volta enche conforme o tempo passa. */}
      <View style={styles.relogio}>
        <RelogioCircular tamanho={relogio} fracao={1 - restante / totalMs} espessura={escala < 0.85 ? 8 : 10}>
          <MaterialIcons name="ac-unit" size={escala < 0.85 ? 16 : 20} color={cores.primaryContainer} />
          <Text
            style={[styles.tempo, { fontSize: tamanhoTempo, lineHeight: Math.round(tamanhoTempo * 1.17) }]}
            accessibilityLabel={`Faltam ${formatarTempo(restante)}`}
          >
            {formatarTempo(restante)}
          </Text>
          <Text style={styles.recompensa}>+{pts(tarefa.duracaoMinutos)} ao final</Text>
        </RelogioCircular>
      </View>

      <View style={styles.centro}>
        <BalaoFala texto={mostrarCena && sozinho ? falaSozinha : fala} />

        {/* Palco: ocupa o que sobra entre o balão e o rodapé e dita o tamanho da cena ou do mascote. */}
        <View style={styles.palco} onLayout={(e) => setAlturaPalco(Math.round(e.nativeEvent.layout.height))}>
          {mostrarCena && endAt !== null ? (
            <CenaBanquisa
              largura={larguraPalco}
              altura={alturaCena}
              cena={banquisa.cena}
              niveis={banquisa.niveis}
              agora={banquisa.agora}
              minha={{ aparencia, tarefa: tarefa.nome, fimPrevisto: endAt, nivel: meuNivel }}
              forcaRecebida={forcaAgora?.id ?? null}
              onRecolher={alternarBanquisa}
            />
          ) : null}
          {tamanhoMascote >= MASCOTE_MIN ? <Mascote tamanho={tamanhoMascote} estado="focando" /> : null}
        </View>

        {/* Reações "Força! 🐟" que os amigos mandaram neste foco. */}
        <ListaForcas recebidas={banquisa.recebidas} agora={banquisa.agora} />

        {recolhida ? (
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
        ) : null}

        {forcaAgora ? (
          <AvisoForca key={forcaAgora.id} username={forcaAgora.username} onFim={banquisa.dispensarForca} />
        ) : null}
      </View>

      {/* Regras à esquerda e "Desistir" à direita, numa linha só. */}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
    padding: espaco.lg,
    gap: espaco.md,
  },
  telaCompacta: {
    paddingVertical: espaco.md,
    gap: espaco.sm,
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
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.sm,
  },
  palco: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  relogio: {
    alignItems: 'center',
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

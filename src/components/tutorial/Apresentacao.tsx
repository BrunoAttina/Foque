import { useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { EstadoFoque } from '../../domain/aparencias';
import { useAparenciaAtual } from '../../store/aparencia';
import { cores, espaco, raio, tipografia } from '../../theme';
import { BalaoFala } from '../BalaoFala';
import { Botao } from '../Botao';
import { Mascote } from '../Mascote';
import { BanquisaParada } from './BanquisaParada';

interface Pagina {
  /** Fala do Foque no balão (o título da tela). */
  fala: string;
  texto: string;
  /** O Foque animado, ou a ilustração da Banquisa. */
  ilustracao: EstadoFoque | 'banquisa';
}

/** Textos da apresentação. Ver Documentacao/tutorial.md (seção 2). */
export const PAGINAS: Pagina[] = [
  {
    fala: 'Eu sou o Foque. Vou te ajudar a focar 🦭',
    texto: 'Escolha uma tarefa, larga o celular e eu fico de olho.',
    ilustracao: 'acenando',
  },
  {
    fala: 'Regra do Gelo Fino 🧊',
    texto:
      'A cada minuto de foco você ganha 1 ponto. Pode bloquear a tela e deixar o celular de lado, mas se sair do app, você perde o foco.',
    ilustracao: 'focando',
  },
  {
    fala: 'Pontos viram moedas 🐟',
    texto:
      'Cada ponto vale 1 moeda. Os pontos sobem seu nível; as moedas compram novas aparências na Loja. Ainda tem conquistas para desbloquear.',
    ilustracao: 'comemorando',
  },
  {
    fala: 'Foco é melhor em bando',
    texto:
      'Adicione amigos e veja quem está focando junto com você na Banquisa. Enquanto vocês focam, dá para dar +1 Ponto de Foco para cada amigo, uma vez por foco dele. Seu amigo só ganha o ponto se terminar o foco dele, e você só ganha os pontos que receber se terminar o seu. Os pontos recebidos somam à recompensa final.',
    ilustracao: 'banquisa',
  },
];

/**
 * Apresentação do tutorial: telas que passam para o lado, com o Foque falando.
 * "Pular" ou "Bora focar!" chamam onFim. Usada na primeira vez (conta nova) e no "Ver o tutorial" do Perfil.
 */
export function Apresentacao({ onFim }: { onFim: () => void }) {
  const { width: largura, height: altura } = useWindowDimensions();
  const aparencia = useAparenciaAtual();
  const rolagem = useRef<ScrollViewInstance>(null);
  const [pagina, setPagina] = useState(0);
  const ultima = pagina === PAGINAS.length - 1;

  function aoParar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setPagina(Math.round(e.nativeEvent.contentOffset.x / largura));
  }

  function proxima() {
    if (ultima) {
      onFim();
      return;
    }
    const destino = pagina + 1;
    rolagem.current?.scrollTo({ x: destino * largura, animated: true });
    setPagina(destino);
  }

  const larguraConteudo = Math.min(largura - 2 * espaco.lg, 420);
  // Em telas baixas, ilustração e letra menores para o texto caber sem rolar.
  const compacta = altura < 760;
  const tamanhoMascote = compacta ? 130 : 180;
  const larguraBanquisa = Math.min(larguraConteudo, Math.round(altura * (compacta ? 0.22 : 0.4) * (1040 / 700)));
  const vao = compacta ? espaco.md : espaco.lg;

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.topo}>
        <Text style={styles.passo}>
          {pagina + 1} de {PAGINAS.length}
        </Text>
        <Pressable onPress={onFim} hitSlop={12} accessibilityRole="button" accessibilityLabel="Pular o tutorial">
          <Text style={styles.pular}>Pular</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={rolagem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={aoParar}
        style={styles.paginas}
      >
        {PAGINAS.map((p, i) => (
          <ScrollView
            key={p.fala}
            style={{ width: largura }}
            contentContainerStyle={styles.pagina}
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={i !== pagina}
            importantForAccessibility={i === pagina ? 'auto' : 'no-hide-descendants'}
          >
            <View style={{ width: larguraConteudo, gap: vao, alignItems: 'center' }}>
              <BalaoFala texto={p.fala} />
              {p.ilustracao === 'banquisa' ? (
                <BanquisaParada largura={larguraBanquisa} aparencia={aparencia} />
              ) : (
                <Mascote tamanho={tamanhoMascote} estado={p.ilustracao} />
              )}
              <Text style={[styles.texto, compacta && styles.textoCompacto]}>{p.texto}</Text>
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.rodape}>
        <View style={styles.bolinhas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {PAGINAS.map((p, i) => (
            <View key={p.fala} style={[styles.bolinha, i === pagina && styles.bolinhaAtual]} />
          ))}
        </View>
        <Botao
          titulo={ultima ? 'Bora focar!' : 'Próximo'}
          icone={ultima ? 'ac-unit' : 'arrow-forward'}
          grande={ultima}
          onPress={proxima}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
  },
  passo: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
  },
  pular: {
    ...tipografia.labelLg,
    color: cores.primary,
  },
  paginas: {
    flex: 1,
  },
  pagina: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: espaco.lg,
  },
  texto: {
    ...tipografia.bodyLg,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  textoCompacto: {
    ...tipografia.bodyMd,
  },
  rodape: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.lg,
    gap: espaco.md,
  },
  bolinhas: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: espaco.sm,
  },
  bolinha: {
    width: 8,
    height: 8,
    borderRadius: raio.full,
    backgroundColor: cores.outlineVariant,
  },
  bolinhaAtual: {
    width: 24,
    backgroundColor: cores.primaryContainer,
  },
});

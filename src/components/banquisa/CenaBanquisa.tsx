import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import type { AparenciaId } from '../../domain/aparencias';
import {
  animacaoDaFoca,
  animacaoDaTarefa,
  aparenciaDaCena,
  CANTINHO_DO_USUARIO,
  CANTINHOS,
  caixaDaFoca,
  DURACAO_ENTRADA,
  DURACAO_PEIXE,
  type EstadoCena,
  escalaDaCena,
  FLOCOS,
  type FocaDaCena,
  JANELA,
  LADO_AGUA,
  olhaParaDireita,
  origemDaEntrada,
  PEDRINHAS,
  PONTO_DO_PEIXE,
  pontoNaTela,
  TAMANHO_CENARIO,
  textoFaltamMinutos,
  textoForaDaCena,
} from '../../domain/banquisa';
import { emojiDaTarefa } from '../../domain/tarefas';
import { enviarPonto, ErroPonto } from '../../services/pontosDeAmigos';
import { cores, espaco, raio, tipografia } from '../../theme';
import { BalaoFoca, type EstadoPonto, LARGURA_BALAO } from './BalaoFoca';
import { FocaNaCena } from './FocaNaCena';
import { CENARIO_DA_BANQUISA } from './imagensBanquisa';

/** Proporção da janela da cena (largura / altura). */
export const PROPORCAO_CENA = JANELA.largura / JANELA.altura;
/** O balão some sozinho depois disso, sem novo toque. */
const BALAO_SOME_EM = 8000;
/** Balanço lento da banquisa, como se boiasse. */
const BALANCO_MS = 3500;
const EU = 'eu';

export interface MinhaFoca {
  aparencia: AparenciaId;
  tarefa: string;
  fimPrevisto: number;
  nivel: number;
}

interface CenaBanquisaProps {
  /** Espaço disponível; a cena mantém a proporção e fica centralizada. */
  largura: number;
  altura: number;
  cena: EstadoCena;
  niveis: Record<string, number>;
  agora: number;
  minha: MinhaFoca;
  /** id do último Ponto de Foco recebido (um peixinho sobe da sua foca). */
  pontoRecebido: string | null;
  onRecolher: () => void;
}

/** Banquisa do Foco: a sua foca e as dos amigos focando agora. Ver Documentacao/banquisa-do-foco.md. */
export function CenaBanquisa({
  largura,
  altura,
  cena,
  niveis,
  agora,
  minha,
  pontoRecebido,
  onRecolher,
}: CenaBanquisaProps) {
  const escala = escalaDaCena(largura, altura);
  const w = JANELA.largura * escala;
  const h = JANELA.altura * escala;

  // Balão aberto (id da foca) e quando foi o último toque (some sozinho depois).
  const [selecionada, setSelecionada] = useState<{ id: string; em: number } | null>(null);
  const [alturaBalao, setAlturaBalao] = useState(86);
  // Reações mandadas nesta tela: chave "userId|início do foco dele".
  const [pontos, setPontos] = useState<Record<string, { estado: EstadoPonto; erro?: string; em: number }>>({});

  const balaoAberto = selecionada && agora - selecionada.em < BALAO_SOME_EM ? selecionada.id : null;

  const tocar = useCallback((id: string) => {
    setSelecionada((atual) => (atual?.id === id && Date.now() - atual.em < BALAO_SOME_EM ? null : { id, em: Date.now() }));
  }, []);

  const darPonto = useCallback(
    async (foca: Pick<FocaDaCena, 'userId' | 'inicio'>) => {
      const chave = `${foca.userId}|${foca.inicio}`;
      setPontos((atuais) => {
        const atual = atuais[chave]?.estado;
        if (atual === 'enviando' || atual === 'enviado' || atual === 'repetido') return atuais;
        return { ...atuais, [chave]: { estado: 'enviando', em: Date.now() } };
      });
      setSelecionada({ id: foca.userId, em: Date.now() });
      try {
        // 'repetido': este foco do amigo já recebeu ponto seu (ex.: você saiu e começou outro foco).
        const resultado = await enviarPonto(foca.userId);
        setPontos((atuais) => ({ ...atuais, [chave]: { estado: resultado, em: Date.now() } }));
      } catch (e) {
        const erro = e instanceof ErroPonto ? e.message : 'Não deu para enviar o ponto.';
        setPontos((atuais) => ({ ...atuais, [chave]: { estado: 'erro', erro, em: Date.now() } }));
      }
      setSelecionada({ id: foca.userId, em: Date.now() });
    },
    [],
  );

  // Segurar uma foca de amigo dá +1 ponto direto. A lista fica num ref para o callback
  // continuar o mesmo entre os renders (as focas são memo).
  const focasRef = useRef(cena.focas);
  useEffect(() => {
    focasRef.current = cena.focas;
  }, [cena.focas]);
  const segurar = useCallback(
    (id: string) => {
      const foca = focasRef.current.find((f) => f.userId === id);
      if (foca && !foca.saida) void darPonto(foca);
    },
    [darPonto],
  );
  const focasPorId = new Map(cena.focas.map((f) => [f.userId, f]));

  if (escala <= 0) return null;

  const meuRestante = Math.max(0, minha.fimPrevisto - agora);
  const ordenadas = [...cena.focas].sort((a, b) => CANTINHOS[a.cantinho].y - CANTINHOS[b.cantinho].y);

  // Ladrilhos da água (o WebP animado não repete sozinho).
  const ladoAgua = LADO_AGUA * escala;
  const ladrilhos: { left: number; top: number }[] = [];
  for (let top = 0; top < h; top += ladoAgua) {
    for (let left = 0; left < w; left += ladoAgua) ladrilhos.push({ left, top });
  }

  // Balão: ao lado da foca (do lado do centro da cena), sem cobrir ela.
  // Se não couber dos lados, em cima da cabeça ou embaixo dos pés.
  let balao: ReactNode = null;
  if (balaoAberto) {
    const ehEu = balaoAberto === EU;
    const foca = ehEu ? null : focasPorId.get(balaoAberto);
    if (ehEu || foca) {
      const cantinho = CANTINHOS[ehEu ? CANTINHO_DO_USUARIO : foca!.cantinho];
      const apoio = pontoNaTela(cantinho, escala);
      const px = cantinho.escala * escala;
      const meiaFoca = 62 * px;
      const corpo = apoio.y - 80 * px;
      const cabe = (lado: 'esq' | 'dir') =>
        lado === 'esq' ? apoio.x - meiaFoca - 4 >= LARGURA_BALAO : w - (apoio.x + meiaFoca) - 4 >= LARGURA_BALAO;
      const preferido = apoio.x >= w / 2 ? 'esq' : 'dir';
      const outro = preferido === 'esq' ? 'dir' : 'esq';
      const lado = cabe(preferido) ? preferido : cabe(outro) ? outro : null;

      let left: number;
      let top: number;
      if (lado) {
        left = lado === 'esq' ? apoio.x - meiaFoca - LARGURA_BALAO : apoio.x + meiaFoca;
        top = corpo - alturaBalao / 2;
      } else {
        left = apoio.x - LARGURA_BALAO / 2;
        top = apoio.y - 150 * px - alturaBalao - 4;
        if (top < 4) top = apoio.y + 10 * px;
      }
      left = Math.max(4, Math.min(left, w - LARGURA_BALAO - 4));
      top = Math.max(4, Math.min(top, h - alturaBalao - 4));

      if (ehEu) {
        balao = (
          <BalaoFoca
            titulo={`Você · Nv.${minha.nivel}`}
            tarefa={`${emojiDaTarefa(minha.tarefa)} ${minha.tarefa}`}
            situacao={textoFaltamMinutos(meuRestante)}
            ponto={null}
            left={left}
            top={top}
            onMedir={setAlturaBalao}
          />
        );
      } else if (foca) {
        const chave = `${foca.userId}|${foca.inicio}`;
        const envio = pontos[chave];
        const nivel = niveis[foca.userId];
        const situacao = foca.saida
          ? foca.saida.motivo === 'concluiu'
            ? 'Concluiu o foco! 🎉'
            : 'Saiu do foco. 💦'
          : textoFaltamMinutos(foca.fimPrevisto - agora);
        balao = (
          <BalaoFoca
            titulo={`@${foca.username}${nivel ? ` · Nv.${nivel}` : ''}`}
            tarefa={`${emojiDaTarefa(foca.tarefa)} ${foca.tarefa}`}
            situacao={situacao}
            ponto={foca.saida ? null : (envio?.estado ?? 'pode')}
            erro={envio?.estado === 'erro' ? envio.erro : null}
            onPonto={() => void darPonto(foca)}
            left={left}
            top={top}
            onMedir={setAlturaBalao}
          />
        );
      }
    }
  }

  const meuApoio = CANTINHOS[CANTINHO_DO_USUARIO];

  return (
    <View style={[styles.area, { width: largura, height: altura }]}>
      <View style={[styles.janela, { width: w, height: h }]}>
        {/* Água: fundo azul + ladrilhos animados. */}
        {ladrilhos.map((l) => (
          <Image
            key={`${l.left}-${l.top}`}
            source={CENARIO_DA_BANQUISA.agua}
            style={{ position: 'absolute', left: l.left, top: l.top, width: ladoAgua, height: ladoAgua }}
            pointerEvents="none"
            accessible={false}
          />
        ))}

        {/* Toque fora das focas fecha o balão. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setSelecionada(null)}
          accessible={false}
        />

        <Balanco>
          <Image
            source={CENARIO_DA_BANQUISA.banquisa}
            style={{
              position: 'absolute',
              left: -JANELA.x * escala,
              top: -JANELA.y * escala,
              width: TAMANHO_CENARIO.largura * escala,
              height: TAMANHO_CENARIO.altura * escala,
            }}
            pointerEvents="none"
            accessible={false}
          />
          {PEDRINHAS.map((p) => {
            const ponto = pontoNaTela({ x: p.x - 23, y: p.y - 40 }, escala);
            return (
              <Image
                key={`p${p.x}`}
                source={CENARIO_DA_BANQUISA.pedrinhas[p.n]}
                style={{ position: 'absolute', left: ponto.x, top: ponto.y, width: 46 * escala, height: 47 * escala }}
                pointerEvents="none"
                accessible={false}
              />
            );
          })}
          {FLOCOS.map((f) => {
            const ponto = pontoNaTela({ x: f.x - 12, y: f.y - 12 }, escala);
            return (
              <Image
                key={`f${f.x}`}
                source={CENARIO_DA_BANQUISA.floco}
                style={{ position: 'absolute', left: ponto.x, top: ponto.y, width: 24 * escala, height: 24 * escala, opacity: 0.9 }}
                pointerEvents="none"
                accessible={false}
              />
            );
          })}

          {/* Focas, das de trás para as da frente. A sua entra na ordem pela profundidade. */}
          {[...ordenadas.filter((f) => CANTINHOS[f.cantinho].y < meuApoio.y), null, ...ordenadas.filter((f) => CANTINHOS[f.cantinho].y >= meuApoio.y)].map(
            (foca) => {
              if (!foca) {
                return (
                  <FocaNaCena
                    key={EU}
                    id={EU}
                    aparencia={minha.aparencia}
                    animacao={animacaoDaTarefa(minha.tarefa)}
                    apoio={meuApoio}
                    escalaFoca={meuApoio.escala}
                    escalaTela={escala}
                    olhaParaDireita={false}
                    saindo={null}
                    passeia={false}
                    peixe={pontoRecebido}
                    rotulo={`Sua foca: ${minha.tarefa}, ${textoFaltamMinutos(meuRestante)}`}
                    onTocar={tocar}
                  />
                );
              }
              const cantinho = CANTINHOS[foca.cantinho];
              const envio = pontos[`${foca.userId}|${foca.inicio}`];
              const chegando = foca.chegouEm !== null && agora - foca.chegouEm < DURACAO_ENTRADA;
              return (
                <FocaNaCena
                  key={`${foca.userId}|${foca.inicio}`}
                  id={foca.userId}
                  aparencia={aparenciaDaCena(foca.aparencia)}
                  animacao={animacaoDaFoca(foca, agora)}
                  apoio={cantinho}
                  escalaFoca={cantinho.escala}
                  escalaTela={escala}
                  olhaParaDireita={olhaParaDireita(foca.cantinho)}
                  vemDe={chegando ? origemDaEntrada(foca.cantinho) : null}
                  saindo={foca.saida?.motivo ?? null}
                  passeia
                  peixe={envio?.estado === 'enviado' ? String(envio.em) : null}
                  rotulo={`@${foca.username}: ${foca.tarefa}, ${textoFaltamMinutos(foca.fimPrevisto - agora)}`}
                  dica="Toque para ver. Segure para dar +1 ponto."
                  onTocar={tocar}
                  onSegurar={segurar}
                />
              );
            },
          )}
        </Balanco>

        <PeixePulando escala={escala} />

        {balao}

        {cena.foraDaCena > 0 ? (
          <View style={styles.foraDaCena} pointerEvents="none">
            <Text style={styles.textoForaDaCena}>{textoForaDaCena(cena.foraDaCena)}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={onRecolher}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Esconder a banquisa"
          style={({ pressed }) => [styles.recolher, pressed && { opacity: 0.6 }]}
        >
          <MaterialIcons name="visibility-off" size={16} color={cores.onPrimaryContainer} />
        </Pressable>
      </View>
    </View>
  );
}

/** Sobe e desce bem devagar o gelo e as focas, como se a banquisa boiasse. */
function Balanco({ children }: { children: ReactNode }) {
  const [onda] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(onda, { toValue: 1, duration: BALANCO_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(onda, { toValue: 0, duration: BALANCO_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    animacao.start();
    return () => animacao.stop();
  }, [onda]);
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { transform: [{ translateY: onda.interpolate({ inputRange: [0, 1], outputRange: [-1.5, 1.5] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/** Um peixinho pula na água de vez em quando. */
function PeixePulando({ escala }: { escala: number }) {
  // n muda a cada pulo: a imagem monta de novo e começa do primeiro quadro.
  const [pulo, setPulo] = useState({ n: 0, visivel: false });
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    let some: ReturnType<typeof setTimeout>;
    const agendar = (ms: number) => {
      espera = setTimeout(() => {
        setPulo((p) => ({ n: p.n + 1, visivel: true }));
        // Esconde no fim (o último quadro já é vazio; garante se o aparelho repetir a animação).
        some = setTimeout(() => setPulo((p) => ({ ...p, visivel: false })), DURACAO_PEIXE);
        agendar(9000 + Math.random() * 9000);
      }, ms);
    };
    agendar(2500);
    return () => {
      clearTimeout(espera);
      clearTimeout(some);
    };
  }, []);
  if (!pulo.visivel) return null;
  const caixa = caixaDaFoca(PONTO_DO_PEIXE, 1, escala);
  return (
    <Image
      key={pulo.n}
      source={CENARIO_DA_BANQUISA.peixePulando}
      style={{ position: 'absolute', left: caixa.left, top: caixa.top, width: caixa.lado, height: caixa.lado }}
      pointerEvents="none"
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  area: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  janela: {
    overflow: 'hidden',
    borderRadius: raio.xl,
    backgroundColor: '#4FB0E0',
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
  },
  foraDaCena: {
    position: 'absolute',
    left: espaco.sm,
    bottom: espaco.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: raio.full,
    paddingHorizontal: espaco.sm + 2,
    paddingVertical: 3,
    zIndex: 1500,
  },
  textoForaDaCena: {
    ...tipografia.labelMd,
    color: cores.primary,
  },
  recolher: {
    position: 'absolute',
    right: espaco.sm,
    top: espaco.sm,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1500,
  },
});

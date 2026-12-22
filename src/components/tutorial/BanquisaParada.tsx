import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { AparenciaId } from '../../domain/aparencias';
import {
  type AnimacaoFoca,
  CANTINHO_DO_USUARIO,
  CANTINHOS,
  caixaDaFoca,
  JANELA,
  LADO_AGUA,
  olhaParaDireita,
  TAMANHO_CENARIO,
} from '../../domain/banquisa';
import { cores, raio } from '../../theme';
import { CENARIO_DA_BANQUISA, FOCAS_DA_BANQUISA } from '../banquisa/imagensBanquisa';

/** As focas da ilustração: a sua no centro e duas de amigos, focando. */
const ELENCO: { cantinho: number; aparencia: AparenciaId | 'sua'; animacao: AnimacaoFoca }[] = [
  { cantinho: 11, aparencia: 'ninja', animacao: 'focando-escrevendo' },
  { cantinho: CANTINHO_DO_USUARIO, aparencia: 'sua', animacao: 'focando-lendo' },
  { cantinho: 2, aparencia: 'bebe', animacao: 'focando-digitando' },
];
/** Cantinho da foca de onde sobe o peixinho (o Ponto de Foco que ela recebeu). */
const COM_PEIXE = 2;

/**
 * Ilustração da tela "Foco é melhor em bando" do tutorial: a Banquisa com três focas,
 * sem dados reais e sem toque. Usa a mesma arte e o mesmo enquadramento da cena da sessão.
 */
export function BanquisaParada({ largura, aparencia }: { largura: number; aparencia: AparenciaId }) {
  const escala = largura / JANELA.largura;
  const altura = JANELA.altura * escala;
  const ladoAgua = LADO_AGUA * escala;
  const ladrilhos: { left: number; top: number }[] = [];
  for (let top = 0; top < altura; top += ladoAgua) {
    for (let left = 0; left < largura; left += ladoAgua) ladrilhos.push({ left, top });
  }

  return (
    <View
      style={[styles.janela, { width: largura, height: altura }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="A Banquisa do Foco: a sua foca e as de dois amigos focando juntas no gelo"
    >
      {ladrilhos.map((l) => (
        <Image
          key={`${l.left}-${l.top}`}
          source={CENARIO_DA_BANQUISA.agua}
          style={{ position: 'absolute', left: l.left, top: l.top, width: ladoAgua, height: ladoAgua }}
        />
      ))}
      <Image
        source={CENARIO_DA_BANQUISA.banquisa}
        style={{
          position: 'absolute',
          left: -JANELA.x * escala,
          top: -JANELA.y * escala,
          width: TAMANHO_CENARIO.largura * escala,
          height: TAMANHO_CENARIO.altura * escala,
        }}
      />
      {ELENCO.map((foca) => {
        const cantinho = CANTINHOS[foca.cantinho];
        const caixa = caixaDaFoca(cantinho, cantinho.escala, escala);
        const px = cantinho.escala * escala;
        const sombra = { largura: 120 * px, altura: 34 * px };
        const peixe = 72 * px;
        return (
          <View
            key={foca.cantinho}
            style={{ position: 'absolute', left: caixa.left, top: caixa.top, width: caixa.lado, height: caixa.lado }}
          >
            <View
              style={[
                styles.sombra,
                {
                  left: 128 * px - sombra.largura / 2,
                  top: 224 * px - sombra.altura / 2,
                  width: sombra.largura,
                  height: sombra.altura,
                  borderRadius: sombra.largura / 2,
                },
              ]}
            />
            <Image
              source={FOCAS_DA_BANQUISA[foca.aparencia === 'sua' ? aparencia : foca.aparencia][foca.animacao]}
              style={[styles.arte, olhaParaDireita(foca.cantinho) && styles.espelhada]}
              contentFit="contain"
            />
            {foca.cantinho === COM_PEIXE ? (
              <Image
                source={CENARIO_DA_BANQUISA.peixeReacao}
                style={{ position: 'absolute', left: 128 * px - peixe / 2, top: 10 * px, width: peixe, height: peixe }}
                contentFit="contain"
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  janela: {
    overflow: 'hidden',
    borderRadius: raio.xl,
    backgroundColor: '#4FB0E0',
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
  },
  sombra: {
    position: 'absolute',
    backgroundColor: 'rgba(35, 80, 110, 0.22)',
  },
  arte: {
    width: '100%',
    height: '100%',
  },
  espelhada: {
    transform: [{ scaleX: -1 }],
  },
});

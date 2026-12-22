import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type Href, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { moedas as textoMoedas } from '../../domain/mensagens';
import { type Passo, PASSOS } from '../../services/tutorial';
import { useAuth } from '../../store/auth';
import { usePrimeirosPassos } from '../../store/primeirosPassos';
import { cartao, cores, espaco, raio, tipografia } from '../../theme';
import { BarraProgresso } from '../BarraProgresso';
import { Botao } from '../Botao';

type NomeIcone = ComponentProps<typeof MaterialIcons>['name'];

/** Textos e atalhos de cada passo. Ver Documentacao/tutorial.md (seção 3). */
const INFO: Record<Passo, { titulo: string; dica: string; icone: NomeIcone; destino: Href | null }> = {
  criar_foco: { titulo: 'Crie seu primeiro foco', dica: 'Na aba Focos', icone: 'add-task', destino: '/tarefas' },
  concluir_foco: { titulo: 'Conclua um foco', dica: 'Toque em Focar e vá até o fim', icone: 'timer', destino: null },
  adicionar_amigo: { titulo: 'Adicione um amigo', dica: 'Na aba Amigos', icone: 'person-add', destino: '/amigos' },
  conhecer_loja: { titulo: 'Conheça a Loja', dica: 'Veja as aparências do Foque', icone: 'storefront', destino: '/loja' },
};

/**
 * Cartão "Primeiros passos" no topo da aba Focar, para contas novas.
 * Os passos são marcados sozinhos (o servidor confere); com os 4 feitos, a pessoa ganha moedas.
 */
export function CartaoPrimeirosPassos() {
  const router = useRouter();
  const dispensadoNoPerfil = useAuth((s) => s.perfil?.passosDispensadosEm !== null);
  const dados = usePrimeirosPassos((s) => s.dados);
  const comemorar = usePrimeirosPassos((s) => s.comemorar);
  const dispensar = usePrimeirosPassos((s) => s.dispensar);

  if (dispensadoNoPerfil || !dados || dados.dispensado) return null;

  const feitos = PASSOS.filter((p) => dados.feitos[p]).length;
  const completo = feitos === PASSOS.length;
  // O próximo a fazer fica destacado.
  const proximo = PASSOS.find((p) => !dados.feitos[p]);

  if (completo) {
    return (
      <View style={[cartao, styles.cartao, styles.cartaoCompleto]}>
        <Text style={styles.emojiFim}>🎉</Text>
        <Text style={styles.tituloFim}>Mandou bem!</Text>
        <Text style={styles.textoFim}>Agora é só manter o gelo firme. 🧊</Text>
        {dados.recompensado ? (
          <Text style={styles.recompensa}>
            {comemorar ? 'Você ganhou ' : 'Você já ganhou '}+{textoMoedas(dados.moedas)} 🐟
          </Text>
        ) : null}
        <Botao titulo="Fechar" variante="secundario" onPress={dispensar} />
      </View>
    );
  }

  return (
    <View style={[cartao, styles.cartao]}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo} accessibilityRole="header">
          Primeiros passos
        </Text>
        <Text style={styles.contagem}>
          {feitos} de {PASSOS.length}
        </Text>
        <Pressable
          onPress={dispensar}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Fechar os primeiros passos"
        >
          <MaterialIcons name="close" size={20} color={cores.onSurfaceVariant} />
        </Pressable>
      </View>

      <BarraProgresso fracao={feitos / PASSOS.length} />
      <Text style={styles.premio}>Complete tudo e ganhe {textoMoedas(dados.moedas)} 🐟</Text>

      <View style={styles.lista}>
        {PASSOS.map((passo) => {
          const info = INFO[passo];
          const feito = dados.feitos[passo];
          const destaque = passo === proximo;
          return (
            <Pressable
              key={passo}
              onPress={info.destino && !feito ? () => router.push(info.destino as Href) : undefined}
              disabled={feito || !info.destino}
              accessibilityRole={info.destino && !feito ? 'button' : 'text'}
              accessibilityState={{ checked: feito }}
              accessibilityLabel={`${info.titulo}${feito ? ', feito' : `. ${info.dica}`}`}
              style={({ pressed }) => [styles.passo, destaque && styles.passoDestaque, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.icone, feito && styles.iconeFeito]}>
                <MaterialIcons
                  name={feito ? 'check' : info.icone}
                  size={18}
                  color={feito ? '#ffffff' : destaque ? cores.primary : cores.onSurfaceVariant}
                />
              </View>
              <View style={styles.textos}>
                <Text style={[styles.tituloPasso, feito && styles.tituloFeito]}>{info.titulo}</Text>
                {feito ? null : <Text style={styles.dica}>{info.dica}</Text>}
              </View>
              {info.destino && !feito ? (
                <MaterialIcons name="chevron-right" size={20} color={cores.outline} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.sm,
  },
  cartaoCompleto: {
    alignItems: 'center',
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  titulo: {
    ...tipografia.headlineSm,
    color: cores.primary,
    flex: 1,
  },
  tituloFim: {
    ...tipografia.headlineSm,
    color: cores.primary,
  },
  contagem: {
    ...tipografia.labelMd,
    color: cores.secondary,
  },
  premio: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  lista: {
    gap: espaco.xs,
    marginTop: espaco.xs,
  },
  passo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    borderRadius: raio.lg,
    paddingHorizontal: espaco.sm,
    paddingVertical: espaco.sm,
  },
  passoDestaque: {
    backgroundColor: cores.surfaceContainerLow,
  },
  icone: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: cores.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconeFeito: {
    backgroundColor: cores.mint,
  },
  textos: {
    flex: 1,
  },
  tituloPasso: {
    ...tipografia.labelLg,
    color: cores.onSurface,
  },
  tituloFeito: {
    color: cores.onSurfaceVariant,
    textDecorationLine: 'line-through',
  },
  dica: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  emojiFim: {
    fontSize: 32,
  },
  textoFim: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  recompensa: {
    ...tipografia.labelLg,
    color: cores.secondary,
  },
});

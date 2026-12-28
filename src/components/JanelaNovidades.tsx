import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EMAIL_CONTATO, NOVIDADES } from '../domain/novidades';
import { VERSAO_TERMOS } from '../domain/termos';
import { useAuth } from '../store/auth';
import { useNovidades } from '../store/novidades';
import { cartao, cores, espaco, fontes, raio, rotuloSecao, tipografia } from '../theme';
import { Botao } from './Botao';
import { FoqueNoCirculo } from './FoqueNoCirculo';
import { abrirPagina } from './LinksLegais';
import { Opcao } from './Opcao';

const NAO_MOSTRAR = 'Não mostrar de novo até a próxima atualização';

/** Novidades da versão, por cima das abas, ao abrir o app. Textos em src/domain/novidades.ts. */
export function JanelaNovidades() {
  const insets = useSafeAreaInsets();
  const mostrar = useNovidades((s) => s.mostrar);
  // Enquanto o perfil carrega, as abas podem aparecer por um instante antes dos termos, do @ ou do tutorial.
  const contaPronta = useAuth(
    ({ perfil }) =>
      !!perfil?.username &&
      perfil.tutorialVistoEm !== null &&
      (perfil.termosVersao === undefined || (perfil.termosVersao ?? 0) >= VERSAO_TERMOS),
  );
  const [naoMostrar, setNaoMostrar] = useState(false);

  function fechar() {
    useNovidades.getState().fechar(naoMostrar);
  }

  return (
    <Modal
      visible={mostrar && contaPronta}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={fechar}
    >
      <View
        style={[
          styles.fundo,
          { paddingTop: insets.top + espaco.md, paddingBottom: insets.bottom + espaco.md },
        ]}
      >
        <View style={styles.janela} accessibilityViewIsModal>
          <View style={styles.topo}>
            <FoqueNoCirculo />
            <View style={styles.titulos}>
              <Text style={styles.titulo} accessibilityRole="header">
                Novidades do Foque
              </Text>
              <View style={styles.versao}>
                <Text style={styles.textoVersao}>Versão {NOVIDADES.versao}</Text>
              </View>
            </View>
          </View>

          <ScrollView style={styles.rolagem} contentContainerStyle={styles.conteudo}>
            <Text style={styles.mensagem}>
              Olá! O Foque está em período de testes e eu agradeço muito pela sua ajuda. Qualquer sugestão que você
              tiver, não hesite em entrar em contato com o Prof.{'\u00A0'}Bruno através do e-mail{' '}
              <Text
                style={styles.link}
                accessibilityRole="link"
                onPress={() => abrirPagina(`mailto:${EMAIL_CONTATO}?subject=${encodeURIComponent('Sugestão para o Foque')}`)}
              >
                {EMAIL_CONTATO}
              </Text>{' '}
              ou pelo WhatsApp.
            </Text>

            <Text style={rotuloSecao}>O que mudou</Text>
            <View style={[cartao, styles.lista]}>
              {NOVIDADES.itens.map((item) => (
                <View key={item.titulo} style={styles.item}>
                  <MaterialIcons name={item.icone} size={20} color={cores.primary} />
                  <View style={styles.textosItem}>
                    <Text style={styles.tituloItem}>{item.titulo}</Text>
                    <Text style={styles.textoItem}>{item.texto}</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <Opcao tipo="caixa" marcada={naoMostrar} onPress={() => setNaoMostrar((v) => !v)} rotulo={NAO_MOSTRAR}>
            {NAO_MOSTRAR}
          </Opcao>
          <Botao titulo="Bora focar!" onPress={fechar} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espaco.md,
    backgroundColor: 'rgba(19,27,46,0.55)', // onSurface translúcido
  },
  janela: {
    width: '100%',
    maxWidth: 420,
    flexShrink: 1,
    gap: espaco.md,
    padding: espaco.md + espaco.xs,
    backgroundColor: cores.surface,
    borderRadius: raio.xl,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + espaco.xs,
  },
  titulos: {
    flex: 1,
    alignItems: 'flex-start',
    gap: espaco.xs,
  },
  titulo: {
    ...tipografia.headlineMd,
    color: cores.onSurface,
  },
  versao: {
    backgroundColor: cores.primaryFixed,
    borderRadius: raio.full,
    paddingHorizontal: espaco.sm + 2,
    paddingVertical: espaco.xs,
  },
  textoVersao: {
    ...tipografia.labelMd,
    color: cores.onPrimaryContainer,
  },
  // Só o meio rola: a caixa e o botão ficam sempre à vista.
  rolagem: {
    flexGrow: 0,
    flexShrink: 1,
  },
  conteudo: {
    gap: espaco.sm + espaco.xs,
  },
  mensagem: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  link: {
    fontFamily: fontes.jakartaBold,
    color: cores.primary,
  },
  lista: {
    gap: espaco.sm + espaco.xs,
    // Sem sombra: a rolagem cortaria as bordas dela.
    elevation: 0,
    shadowOpacity: 0,
  },
  item: {
    flexDirection: 'row',
    gap: espaco.sm + 2,
  },
  textosItem: {
    flex: 1,
    gap: 2,
  },
  tituloItem: {
    ...tipografia.labelLg,
    lineHeight: 20,
    color: cores.onSurface,
  },
  textoItem: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
});

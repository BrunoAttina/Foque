import { StyleSheet, Text } from 'react-native';

import { LINK_PRIVACIDADE, LINK_TERMOS } from '../domain/links';
import { cores, fontes } from '../theme';
import { abrirPagina } from './LinksLegais';
import { Opcao } from './Opcao';

interface AceiteTermosProps {
  aceito: boolean;
  onMudar: (aceito: boolean) => void;
  desativado?: boolean;
}

export const FALTA_ACEITE = 'Para continuar, marque que aceita os termos.';

/** Caixa de aceite dos termos e da idade mínima (Cadastro e tela de termos). */
export function AceiteTermos({ aceito, onMudar, desativado }: AceiteTermosProps) {
  return (
    <Opcao
      tipo="caixa"
      marcada={aceito}
      onPress={() => onMudar(!aceito)}
      rotulo="Tenho 13 anos ou mais e aceito os Termos de Uso e a Política de Privacidade"
      desativada={desativado}
    >
      Tenho 13 anos ou mais e aceito os{' '}
      <Text style={styles.link} onPress={() => abrirPagina(LINK_TERMOS)}>
        Termos de Uso
      </Text>{' '}
      e a{' '}
      <Text style={styles.link} onPress={() => abrirPagina(LINK_PRIVACIDADE)}>
        Política de Privacidade
      </Text>
      .
    </Opcao>
  );
}

const styles = StyleSheet.create({
  link: {
    fontFamily: fontes.jakartaBold,
    color: cores.primary,
  },
});

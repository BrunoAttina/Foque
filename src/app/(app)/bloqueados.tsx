import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Botao } from '../../components/Botao';
import { desbloquearPessoa, ErroModeracao, listarBloqueados, type PessoaBloqueada } from '../../services/moderacao';
import { cartao, cores, espaco, tipografia } from '../../theme';

function mensagemDe(e: unknown) {
  return e instanceof ErroModeracao ? e.message : 'Algo deu errado.';
}

// Pessoas bloqueadas, com a opção de desbloquear. Abre pelo Perfil. Ver Documentacao/moderacao.md.
export default function TelaBloqueados() {
  // null: ainda não carregou.
  const [pessoas, setPessoas] = useState<PessoaBloqueada[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupadoCom, setOcupadoCom] = useState<string | null>(null);

  const carregar = useCallback(
    () =>
      listarBloqueados().then(
        (lista) => {
          setPessoas(lista);
          setErro(null);
        },
        (e) => setErro(mensagemDe(e)),
      ),
    [],
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function desbloquear(pessoa: PessoaBloqueada) {
    setOcupadoCom(pessoa.id);
    try {
      await desbloquearPessoa(pessoa.id);
      setPessoas((lista) => (lista ?? []).filter((p) => p.id !== pessoa.id));
      setErro(null);
    } catch (e) {
      setErro(mensagemDe(e));
    } finally {
      setOcupadoCom(null);
    }
  }

  return (
    <ScrollView style={styles.tela} contentContainerStyle={styles.conteudo}>
      <Text style={styles.texto}>
        Vocês não veem o perfil um do outro nem podem ser amigos. Desbloquear não refaz a amizade.
      </Text>

      {erro ? (
        <View style={styles.bloco}>
          <Text style={styles.erro}>{erro}</Text>
          {pessoas === null ? <Botao titulo="Tentar de novo" variante="secundario" onPress={carregar} /> : null}
        </View>
      ) : null}

      {pessoas === null && !erro ? <ActivityIndicator color={cores.primary} /> : null}
      {pessoas?.length === 0 ? <Text style={styles.vazio}>Você não bloqueou ninguém. 🐟</Text> : null}

      {pessoas?.map((pessoa) => (
        <View key={pessoa.id} style={[cartao, styles.pessoa]}>
          <View style={styles.linha}>
            <Avatar username={pessoa.username ?? '?'} aparencia={pessoa.aparencia} tamanho={44} />
            <Text style={styles.username} numberOfLines={1}>
              {/* Sem @ enquanto a pessoa não escolhe outro. */}
              {pessoa.username ? `@${pessoa.username}` : 'Sem nome'}
            </Text>
          </View>
          <Botao
            titulo={ocupadoCom === pessoa.id ? '…' : 'Desbloquear'}
            variante="secundario"
            onPress={() => desbloquear(pessoa)}
            desativado={ocupadoCom !== null}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  conteudo: {
    padding: espaco.margemMobile,
    gap: espaco.md,
    paddingBottom: espaco.xl,
  },
  bloco: {
    gap: espaco.md,
  },
  pessoa: {
    gap: espaco.sm + 4,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + 4,
  },
  username: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
    flex: 1,
  },
  texto: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
  },
  vazio: {
    ...tipografia.bodyLg,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  erro: {
    ...tipografia.bodyMd,
    color: cores.error,
    textAlign: 'center',
  },
});

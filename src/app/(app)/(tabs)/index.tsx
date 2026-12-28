import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BalaoFala } from '../../../components/BalaoFala';
import { Botao } from '../../../components/Botao';
import { CabecalhoApp } from '../../../components/CabecalhoApp';
import { CartaoAvisos } from '../../../components/CartaoAvisos';
import { Mascote } from '../../../components/Mascote';
import { CartaoPrimeirosPassos } from '../../../components/tutorial/CartaoPrimeirosPassos';
import { falas } from '../../../domain/mensagens';
import { emojiDaTarefa, feitaHoje } from '../../../domain/tarefas';
import { useSessao } from '../../../store/sessao';
import { usePrimeirosPassos } from '../../../store/primeirosPassos';
import { useTarefas } from '../../../store/tarefas';
import { cartao, cores, espaco, raio, rotuloSecao, tipografia } from '../../../theme';

export default function TelaFocar() {
  const router = useRouter();
  const iniciar = useSessao((s) => s.iniciar);
  const tarefas = useTarefas((s) => s.tarefas);

  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);

  // Horário de quando a aba ganhou foco: define o que é "hoje" para os focos diários.
  const [hoje, setHoje] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setHoje(Date.now());
      // Primeiros passos (contas novas): o servidor confere o que já foi feito.
      void usePrimeirosPassos.getState().carregar();
    }, []),
  );

  // Sem escolha: o primeiro foco que ainda não foi feito hoje.
  const tarefa =
    tarefas.find((t) => t.id === selecionadaId) ??
    tarefas.find((t) => !feitaHoje(t, hoje)) ??
    tarefas[0] ??
    null;

  const fala = useMemo(
    () => (tarefa ? falas.provocacao(tarefa.nome, tarefa.duracaoMinutos) : falas.semFocos()),
    [tarefa],
  );

  function focar() {
    if (!tarefa) return;
    // A sessão dura o tempo cadastrado no foco.
    iniciar(tarefa, Date.now());
    router.push('/sessao');
  }

  return (
    <View style={styles.tela}>
      <CabecalhoApp />
      <ScrollView contentContainerStyle={styles.conteudo}>
        <CartaoPrimeirosPassos />
        <CartaoAvisos />

        <View style={styles.mascote}>
          <BalaoFala texto={fala} />
          <Mascote tamanho={150} />
        </View>

        {/* Tarefas que precisam do seu foco: a lista dos focos cadastrados. */}
        <View style={styles.secao}>
          <View style={styles.linhaSecao}>
            <Text style={[rotuloSecao, styles.rotuloTarefas]}>Tarefas que precisam do seu foco</Text>
            <Pressable
              onPress={() => router.push('/tarefas')}
              accessibilityRole="button"
              accessibilityLabel="Gerenciar focos"
              hitSlop={10}
            >
              <MaterialIcons name="tune" size={20} color={cores.primary} />
            </Pressable>
          </View>

          {tarefas.length > 0 ? (
            <View style={styles.lista} accessibilityRole="radiogroup">
              {tarefas.map((t) => {
                const ativa = t.id === tarefa?.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setSelecionadaId(t.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: ativa }}
                    accessibilityLabel={`${t.nome}, ${t.duracaoMinutos} minutos${t.repeteDiariamente ? ', todo dia' : ''}${feitaHoje(t, hoje) ? ', feito hoje' : ''}`}
                    style={({ pressed }) => [styles.itemTarefa, ativa && styles.itemTarefaAtiva, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={styles.emojiMissao}>{emojiDaTarefa(t.nome)}</Text>
                    <Text style={[styles.nomeTarefa, ativa && { color: cores.primary }]} numberOfLines={1}>
                      {t.nome}
                    </Text>
                    {feitaHoje(t, hoje) ? (
                      <MaterialIcons name="check-circle" size={18} color={cores.secondary} />
                    ) : t.repeteDiariamente ? (
                      <MaterialIcons name="repeat" size={18} color={cores.onSurfaceVariant} />
                    ) : null}
                    <Text style={styles.duracaoTarefa}>{t.duracaoMinutos} min</Text>
                    <MaterialIcons
                      name={ativa ? 'radio-button-checked' : 'radio-button-unchecked'}
                      size={20}
                      color={ativa ? cores.primaryContainer : cores.outlineVariant}
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={[cartao, styles.vazio]}>
              <Text style={styles.tituloVazio}>Nenhum foco cadastrado</Text>
              <Text style={styles.textoVazio}>
                Para focar, cadastre o seu primeiro foco: dê um nome e escolha o tempo.
              </Text>
              <Botao titulo="Criar meu foco" icone="add" onPress={() => router.push('/tarefas')} />
            </View>
          )}
        </View>

        {/* Regra do gelo fino */}
        <View style={styles.regra}>
          <MaterialIcons name="warning" size={22} color={cores.tertiary} />
          <View style={styles.textosRegra}>
            <Text style={styles.tituloRegra}>Regra do Gelo Fino</Text>
            <Text style={styles.textoRegra}>
              A cada 1 minuto de foco você ganha 1 ponto. Pode bloquear a tela e deixar o celular de lado, mas se
              sair do app, o gelo quebra e a sessão é perdida!
            </Text>
          </View>
        </View>

        <View style={styles.cta}>
          <Botao
            titulo="Focar"
            icone="ac-unit"
            grande
            onPress={focar}
            desativado={!tarefa}
          />
          <View style={styles.vigiando}>
            <MaterialIcons name="verified" size={14} color={cores.secondary} />
            <Text style={styles.textoVigiando}>Foque estará vigiando sua tela</Text>
          </View>
        </View>
      </ScrollView>
    </View>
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
  mascote: {
    alignItems: 'center',
    gap: espaco.xs,
  },
  secao: {
    gap: espaco.sm,
  },
  linhaSecao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: espaco.xs,
  },
  vazio: {
    gap: espaco.sm,
    padding: espaco.md,
  },
  tituloVazio: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
    textAlign: 'center',
  },
  textoVazio: {
    ...tipografia.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: espaco.xs,
  },
  rotuloTarefas: {
    flex: 1,
  },
  lista: {
    gap: espaco.sm,
  },
  itemTarefa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.surfaceContainerLowest,
    borderRadius: raio.md,
    borderWidth: 2,
    borderColor: cores.iceBorder,
    paddingHorizontal: espaco.sm + 4,
    paddingVertical: espaco.sm + 2,
  },
  itemTarefaAtiva: {
    borderColor: cores.primaryContainer,
    backgroundColor: cores.surfaceContainerLow,
  },
  nomeTarefa: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
    flex: 1,
  },
  duracaoTarefa: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
  },
  emojiMissao: {
    fontSize: 22,
  },
  regra: {
    flexDirection: 'row',
    gap: espaco.sm,
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255,218,210,0.45)',
    borderRadius: raio.lg,
    padding: espaco.md,
  },
  textosRegra: {
    flex: 1,
    gap: 2,
  },
  tituloRegra: {
    ...tipografia.labelLg,
    color: cores.onTertiaryFixed,
  },
  textoRegra: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
    lineHeight: 18,
  },
  cta: {
    gap: espaco.sm,
    alignItems: 'stretch',
  },
  vigiando: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.xs,
  },
  textoVigiando: {
    ...tipografia.labelSm,
    color: cores.onSurfaceVariant,
  },
});

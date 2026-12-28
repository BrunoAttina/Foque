import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../../components/Avatar';
import { Botao } from '../../../components/Botao';
import { CabecalhoApp } from '../../../components/CabecalhoApp';
import { CartaoNivel } from '../../../components/CartaoNivel';
import { LinksLegais } from '../../../components/LinksLegais';
import { ResumoConquistas } from '../../../components/ResumoConquistas';
import { tituloDoNivel } from '../../../domain/niveis';
import { nivelPorPontos } from '../../../domain/pontos';
import { sair } from '../../../services/auth';
import { contarSessoesConcluidas } from '../../../services/sessoes';
import { contarAmigos } from '../../../services/amizades';
import { useAparenciaAtual } from '../../../store/aparencia';
import { useAuth } from '../../../store/auth';
import { useSessao } from '../../../store/sessao';
import { cartao, cores, espaco, tipografia } from '../../../theme';

export default function TelaMeuPerfil() {
  const router = useRouter();
  const username = useAuth((s) => s.perfil?.username) ?? '';
  const meuId = useAuth((s) => s.session?.user.id);
  const aparencia = useAparenciaAtual();
  const [amigos, setAmigos] = useState<number | null>(null);
  const pontos = useSessao((s) => s.pontosTotais);
  const [sessoes, setSessoes] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      contarSessoesConcluidas().then(setSessoes);
      // Sem conexão: mantém os últimos números.
      contarAmigos().then(setAmigos, () => undefined);
    }, []),
  );

  const nivel = nivelPorPontos(pontos);

  return (
    <View style={styles.tela}>
      <CabecalhoApp />
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.identidade}>
          <Avatar username={username} aparencia={aparencia} tamanho={96} />
          <Text style={styles.username}>@{username}</Text>
          <Text style={styles.titulo}>{tituloDoNivel(nivel)}</Text>

          {/* Tocar abre a aba Amigos. */}
          <View style={styles.conexoes}>
            <Conexao
              valor={amigos ?? undefined}
              rotulo={amigos === 1 ? 'Amigo' : 'Amigos'}
              onPress={() => router.navigate('/amigos')}
            />
          </View>
        </View>

        <CartaoNivel pontos={pontos} />

        {meuId ? <ResumoConquistas userId={meuId} username={username} meu /> : null}

        <View style={styles.estatisticas}>
          <Estatistica valor={String(pontos)} rotulo="Pontos de foco" />
          <Estatistica
            valor={sessoes === null ? '–' : String(sessoes)}
            rotulo="Focos concluídos"
            onPress={() => router.push('/historico')}
          />
          <Estatistica valor={String(nivel)} rotulo="Nível de foco" />
        </View>

        <Botao titulo="Histórico de focos" icone="history" variante="secundario" onPress={() => router.push('/historico')} />
        <Botao titulo="Encontrar amigos" icone="person-add" variante="secundario" onPress={() => router.push('/amigos')} />
        <Botao titulo="Notificações" icone="notifications" variante="secundario" onPress={() => router.push('/avisos')} />
        <Botao titulo="Pessoas bloqueadas" icone="block" variante="secundario" onPress={() => router.push('/bloqueados')} />
        <Botao titulo="Ver o tutorial" icone="school" variante="secundario" onPress={() => router.push('/apresentacao')} />
        <Botao titulo="Sair da conta" icone="logout" variante="secundario" onPress={sair} />
        <Botao
          titulo="Excluir minha conta"
          icone="delete-forever"
          variante="perigo"
          onPress={() => router.push('/excluir-conta')}
        />
        <LinksLegais />
      </ScrollView>
    </View>
  );
}

function Conexao({ valor, rotulo, onPress }: { valor: number | undefined; rotulo: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${valor ?? 0} ${rotulo}. Abre a aba Amigos.`}
      style={({ pressed }) => [styles.conexao, pressed && { opacity: 0.6 }]}
      hitSlop={6}
    >
      <Text style={styles.valorConexao}>{valor ?? '–'}</Text>
      <Text style={styles.rotuloConexao}>{rotulo}</Text>
    </Pressable>
  );
}

function Estatistica({ valor, rotulo, onPress }: { valor: string; rotulo: string; onPress?: () => void }) {
  const conteudo = (
    <>
      <Text style={styles.valor}>{valor}</Text>
      <Text style={styles.rotulo}>{rotulo}</Text>
    </>
  );
  if (!onPress) return <View style={[cartao, styles.estatistica]}>{conteudo}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${valor} ${rotulo}. Abre o histórico.`}
      style={({ pressed }) => [cartao, styles.estatistica, pressed && { opacity: 0.6 }]}
    >
      {conteudo}
    </Pressable>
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
  identidade: {
    alignItems: 'center',
    gap: espaco.xs,
    marginTop: espaco.sm,
  },
  username: {
    ...tipografia.headlineLg,
    color: cores.primary,
  },
  titulo: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  conexoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.lg,
    marginTop: espaco.sm,
  },
  conexao: {
    alignItems: 'center',
    minWidth: 88,
  },
  valorConexao: {
    ...tipografia.headlineMd,
    color: cores.onSurface,
  },
  rotuloConexao: {
    ...tipografia.labelMd,
    color: cores.primary,
  },
  estatisticas: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  estatistica: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: espaco.xs,
  },
  valor: {
    ...tipografia.headlineMd,
    color: cores.onSurface,
  },
  rotulo: {
    ...tipografia.labelSm,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
});

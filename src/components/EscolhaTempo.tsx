import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { pts } from '../domain/mensagens';
import { ajustarTempo, TEMPO_MAXIMO, TEMPO_MINIMO, TIPOS_DE_FOCO, tipoDoFoco } from '../domain/tarefas';
import { cores, espaco, raio, tipografia } from '../theme';
import { OpcaoTempo } from './OpcaoTempo';

interface EscolhaTempoProps {
  minutos: number;
  onMudar: (minutos: number) => void;
}

/** Duração do foco: tempos prontos em colunas por tipo e "Outro tempo", de 5 em 5 minutos. */
export function EscolhaTempo({ minutos, onMudar }: EscolhaTempoProps) {
  const tipo = tipoDoFoco(minutos);
  const outro = !tipo.tempos.includes(minutos);

  return (
    <View style={styles.area}>
      <View style={styles.colunas} accessibilityRole="radiogroup">
        {TIPOS_DE_FOCO.map((t) => (
          <View key={t.id} style={styles.coluna}>
            <Text style={[styles.tipo, t.id === tipo.id && styles.tipoAtivo]}>{t.nome}</Text>
            {t.tempos.map((tempo) => (
              <OpcaoTempo key={tempo} minutos={tempo} ativa={tempo === minutos} onPress={() => onMudar(tempo)} />
            ))}
          </View>
        ))}
      </View>

      <View style={[styles.outro, outro && styles.outroAtivo]}>
        <View style={styles.textos}>
          <Text style={styles.rotulo}>Outro tempo</Text>
          <Text style={styles.detalhe}>Foco {tipo.nome.toLowerCase()}</Text>
        </View>
        <BotaoAjuste
          icone="remove"
          rotulo="Diminuir 5 minutos"
          desativado={minutos <= TEMPO_MINIMO}
          onPress={() => onMudar(ajustarTempo(minutos, -1))}
        />
        <View style={styles.valores} accessibilityLiveRegion="polite">
          <Text style={styles.valor}>{minutos} min</Text>
          <Text style={styles.pontos}>+{pts(minutos)}</Text>
        </View>
        <BotaoAjuste
          icone="add"
          rotulo="Aumentar 5 minutos"
          desativado={minutos >= TEMPO_MAXIMO}
          onPress={() => onMudar(ajustarTempo(minutos, 1))}
        />
      </View>
    </View>
  );
}

interface BotaoAjusteProps {
  icone: 'add' | 'remove';
  rotulo: string;
  desativado: boolean;
  onPress: () => void;
}

function BotaoAjuste({ icone, rotulo, desativado, onPress }: BotaoAjusteProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desativado}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desativado }}
      hitSlop={6}
      style={({ pressed }) => [styles.ajuste, (pressed || desativado) && { opacity: 0.4 }]}
    >
      <MaterialIcons name={icone} size={22} color={cores.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  area: {
    gap: espaco.sm + espaco.xs,
  },
  colunas: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  coluna: {
    flex: 1,
    gap: espaco.sm,
  },
  tipo: {
    ...tipografia.labelMd,
    color: cores.onSurfaceVariant,
    textAlign: 'center',
  },
  tipoAtivo: {
    color: cores.primary,
  },
  outro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.surfaceContainerLow,
    borderRadius: raio.md,
    borderWidth: 1.5,
    borderColor: cores.iceBorder,
    paddingHorizontal: espaco.sm + espaco.xs,
    paddingVertical: espaco.sm,
  },
  outroAtivo: {
    borderColor: cores.primaryContainer,
  },
  textos: {
    flex: 1,
  },
  rotulo: {
    ...tipografia.labelLg,
    color: cores.onSurface,
  },
  detalhe: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  ajuste: {
    width: 36,
    height: 36,
    borderRadius: raio.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: cores.outlineVariant,
  },
  valores: {
    // Largura fixa: os botões não andam quando o número ganha um dígito.
    width: 76,
    alignItems: 'center',
  },
  valor: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
  },
  pontos: {
    ...tipografia.labelSm,
    color: cores.primary,
  },
});

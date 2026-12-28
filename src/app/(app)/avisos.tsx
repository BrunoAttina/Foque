import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type ComponentProps, type ReactNode, useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { ajustarHorario, HORARIO_MAXIMO, HORARIO_MINIMO, textoHorario } from '../../domain/avisos';
import {
  agendarLembretes,
  pedirHoraExata,
  pedirPermissao,
  type Permissao,
  registrarAparelho,
  verPermissao,
} from '../../services/notificacoes';
import { type ChaveAviso, useAvisos } from '../../store/avisos';
import { cartao, cores, espaco, raio, rotuloSecao, tipografia } from '../../theme';

type NomeIcone = ComponentProps<typeof MaterialIcons>['name'];

// Notificações: o que a pessoa quer receber. Abre pelo Perfil. Ver Documentacao/notificacoes.md.
export default function TelaAvisos() {
  const avisos = useAvisos();
  // null: ainda não verificou.
  const [permissao, setPermissao] = useState<Permissao | null>(null);

  const verificar = useCallback(() => verPermissao().then(setPermissao), []);

  // A permissão pode mudar nas configurações do celular: confere de novo ao voltar.
  useEffect(() => {
    void verificar();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void verificar();
    });
    return () => assinatura.remove();
  }, [verificar]);

  async function ativar() {
    if (permissao && !permissao.podePedir) {
      await Linking.openSettings();
      return;
    }
    const nova = await pedirPermissao();
    setPermissao(nova);
    useAvisos.setState({ conviteRespondido: true });
    if (nova.concedida) void registrarAparelho();
  }

  function mudar(chave: ChaveAviso, ligado: boolean) {
    avisos.mudar(chave, ligado);
    if (chave === 'lembrete') void agendarLembretes();
    if (chave === 'amizades' || chave === 'amigosFocando') void registrarAparelho();
  }

  function mudarHorario(direcao: 1 | -1) {
    avisos.mudarHorario(ajustarHorario(avisos.horario, direcao));
    void agendarLembretes();
  }

  const bloqueadas = permissao !== null && !permissao.concedida;

  return (
    <ScrollView style={styles.tela} contentContainerStyle={styles.conteudo}>
      {bloqueadas ? (
        <View style={[cartao, styles.aviso]}>
          <Text style={styles.tituloAviso}>As notificações estão desligadas</Text>
          <Text style={styles.texto}>
            {permissao.podePedir
              ? 'O celular precisa da sua permissão para o Foque avisar.'
              : 'Ligue as notificações do Foque nas configurações do celular.'}
          </Text>
          <Botao
            titulo={permissao.podePedir ? 'Ativar notificações' : 'Abrir configurações'}
            icone="notifications"
            onPress={ativar}
          />
        </View>
      ) : null}

      <Text style={rotuloSecao}>Seu foco</Text>
      <View style={[cartao, styles.grupo]}>
        <Linha
          icone="lock-clock"
          titulo="Contagem na tela bloqueada"
          texto="Mostra quanto tempo falta, sem precisar desbloquear."
          ligado={avisos.contagem}
          desativado={bloqueadas}
          onMudar={(v) => mudar('contagem', v)}
        />
        <Linha
          icone="timer"
          titulo="Fim do foco"
          texto="Avisa quando o tempo acaba com a tela bloqueada."
          ligado={avisos.fimDoFoco}
          desativado={bloqueadas}
          onMudar={(v) => mudar('fimDoFoco', v)}
        >
          {avisos.fimDoFoco && permissao?.concedida && !permissao.horaExata ? (
            <Pressable
              onPress={() => void pedirHoraExata().then(verificar)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.dica, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.textoDica}>
                O aviso pode atrasar alguns minutos. Toque aqui para liberar o aviso na hora certa.
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={cores.primary} />
            </Pressable>
          ) : null}
        </Linha>
        <Linha
          icone="alarm"
          titulo="Lembrete para focar"
          texto="Dia sim, dia não. Se você já focou no dia, não toca."
          ligado={avisos.lembrete}
          desativado={bloqueadas}
          onMudar={(v) => mudar('lembrete', v)}
        >
          {avisos.lembrete && !bloqueadas ? (
            <View style={styles.horario}>
              <Text style={styles.rotuloHorario}>Horário</Text>
              <Ajuste
                icone="remove"
                rotulo="30 minutos mais cedo"
                desativado={avisos.horario <= HORARIO_MINIMO}
                onPress={() => mudarHorario(-1)}
              />
              <Text style={styles.valorHorario} accessibilityLiveRegion="polite">
                {textoHorario(avisos.horario)}
              </Text>
              <Ajuste
                icone="add"
                rotulo="30 minutos mais tarde"
                desativado={avisos.horario >= HORARIO_MAXIMO}
                onPress={() => mudarHorario(1)}
              />
            </View>
          ) : null}
        </Linha>
      </View>

      <Text style={rotuloSecao}>Amigos</Text>
      <View style={[cartao, styles.grupo]}>
        <Linha
          icone="person-add"
          titulo="Pedidos de amizade"
          texto="Quando alguém pede sua amizade ou aceita seu pedido."
          ligado={avisos.amizades}
          desativado={bloqueadas}
          onMudar={(v) => mudar('amizades', v)}
        />
        <Linha
          icone="groups"
          titulo="Amigos focando"
          texto="No máximo 2 por dia, das 8h às 22h, e nunca durante o seu foco."
          ligado={avisos.amigosFocando}
          desativado={bloqueadas}
          onMudar={(v) => mudar('amigosFocando', v)}
        />
      </View>

      <Text style={rotuloSecao}>Sons</Text>
      <View style={[cartao, styles.grupo]}>
        <Linha
          icone="volume-up"
          titulo="Som do peixe"
          texto="Toca quando um amigo te dá um ponto durante o foco. No silencioso, não toca."
          ligado={avisos.somDoPeixe}
          onMudar={(v) => mudar('somDoPeixe', v)}
        />
      </View>
    </ScrollView>
  );
}

interface LinhaProps {
  icone: NomeIcone;
  titulo: string;
  texto: string;
  ligado: boolean;
  desativado?: boolean;
  onMudar: (ligado: boolean) => void;
  children?: ReactNode;
}

function Linha({ icone, titulo, texto, ligado, desativado = false, onMudar, children }: LinhaProps) {
  return (
    <View style={[styles.item, desativado && { opacity: 0.5 }]}>
      <View style={styles.linha}>
        <MaterialIcons name={icone} size={22} color={cores.primary} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.texto}>{texto}</Text>
        </View>
        <Switch
          value={ligado}
          onValueChange={onMudar}
          disabled={desativado}
          accessibilityLabel={titulo}
          trackColor={{ false: cores.outlineVariant, true: cores.primaryContainer }}
          thumbColor={cores.surfaceContainerLowest}
        />
      </View>
      {children}
    </View>
  );
}

interface AjusteProps {
  icone: 'add' | 'remove';
  rotulo: string;
  desativado: boolean;
  onPress: () => void;
}

function Ajuste({ icone, rotulo, desativado, onPress }: AjusteProps) {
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
  tela: {
    flex: 1,
    backgroundColor: cores.surface,
  },
  conteudo: {
    padding: espaco.margemMobile,
    gap: espaco.sm + espaco.xs,
    paddingBottom: espaco.xl,
  },
  aviso: {
    gap: espaco.sm,
    marginBottom: espaco.sm,
  },
  tituloAviso: {
    ...tipografia.headlineSm,
    color: cores.primary,
  },
  grupo: {
    gap: espaco.md,
    marginBottom: espaco.sm,
  },
  item: {
    gap: espaco.sm,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm + espaco.xs,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  titulo: {
    ...tipografia.labelLg,
    color: cores.onSurface,
  },
  texto: {
    ...tipografia.bodySm,
    color: cores.onSurfaceVariant,
  },
  dica: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.surfaceContainerLow,
    borderRadius: raio.md,
    paddingHorizontal: espaco.sm + espaco.xs,
    paddingVertical: espaco.sm,
  },
  textoDica: {
    ...tipografia.bodySm,
    color: cores.primary,
    flex: 1,
  },
  horario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.surfaceContainerLow,
    borderRadius: raio.md,
    paddingHorizontal: espaco.sm + espaco.xs,
    paddingVertical: espaco.sm,
  },
  rotuloHorario: {
    ...tipografia.labelLg,
    color: cores.onSurface,
    flex: 1,
  },
  valorHorario: {
    ...tipografia.headlineSm,
    color: cores.onSurface,
    width: 64,
    textAlign: 'center',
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
});

// Conteúdo da janela de novidades, que aparece ao abrir o app. Ver Documentacao/telas.md.
// A cada versão: trocar `versao` (igual à `version` do app.json) e `itens`.
// Quem marcou "Não mostrar de novo" só volta a ver a janela quando `versao` muda.

/** E-mail público do Foque, para sugestões. */
export const EMAIL_CONTATO = 'profbrunoattina@gmail.com';

export const NOVIDADES = {
  versao: '1.0.1',
  itens: [
    {
      icone: 'timer',
      titulo: 'Focos no seu tempo',
      texto: 'Comece com 5 minutos ou vá até 2 horas. Você escolhe.',
    },
    {
      icone: 'emoji-events',
      titulo: 'Conquistas por tipo de foco',
      texto: 'Focos curtos, médios e longos agora têm conquistas próprias, com 7 níveis cada.',
    },
    {
      icone: 'cookie',
      titulo: 'Moedas de cara nova',
      texto: 'Agora elas são biscoitos de peixe.',
    },
    {
      icone: 'wifi-off',
      titulo: 'Mensagens de erro mais claras',
      texto: 'O app avisa se o problema é a sua internet ou se é do nosso lado.',
    },
    {
      icone: 'campaign',
      titulo: 'Tela de novidades',
      texto: 'A cada atualização, você vê aqui o que mudou.',
    },
  ],
} as const;

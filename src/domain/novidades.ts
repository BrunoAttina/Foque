// Conteúdo da janela de novidades, que aparece ao abrir o app. Ver Documentacao/telas.md.
// A cada versão: trocar `versao` (igual à `version` do app.json) e `itens`.
// Quem marcou "Não mostrar de novo" só volta a ver a janela quando `versao` muda.

/** E-mail público do Foque, para sugestões. */
export const EMAIL_CONTATO = 'profbrunoattina@gmail.com';

export const NOVIDADES = {
  versao: '1.1.0',
  itens: [
    {
      icone: 'lock-clock',
      titulo: 'Tempo na tela bloqueada',
      texto: 'Bloqueou a tela no foco? Veja quanto falta sem desbloquear.',
    },
    {
      icone: 'notifications-active',
      titulo: 'Notificações',
      texto: 'Saiba quando seu foco acabou, quem pediu sua amizade e quando seus amigos estão focando.',
    },
    {
      icone: 'alarm',
      titulo: 'Lembrete para focar',
      texto: 'A foca te chama dia sim, dia não, no horário que você escolher. Ligue no Perfil.',
    },
    {
      icone: 'volume-up',
      titulo: 'Peixe com som',
      texto: 'Ganhou um ponto de um amigo durante o foco? Agora dá para ouvir.',
    },
    {
      icone: 'tune',
      titulo: 'Você no controle',
      texto: 'Em Perfil → Notificações, ligue só o que quiser.',
    },
  ],
} as const;

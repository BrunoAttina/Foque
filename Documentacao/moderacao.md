# Termos de uso, denúncias e bloqueio

O @ e o nome dos focos são escritos pelos usuários e vistos por outras pessoas. Para apps assim, a Google Play exige termos aceitos antes, um jeito de denunciar, um jeito de bloquear e alguém que cuide das denúncias ([política](https://support.google.com/googleplay/android-developer/answer/9876937)).

**Status:** código pronto (2026-12-26). Falta aplicar a migration `0016_termos_denuncias_bloqueios.sql`.

## Termos de uso
- Página pública: `docs/termos.html` (https://brunoattina.github.io/Foque/termos.html).
- **Cadastro com e-mail:** a pessoa marca "Tenho 13 anos ou mais e aceito os Termos de Uso e a Política de Privacidade". Sem isso, a conta não é criada.
- **Google e contas antigas:** a tela **Termos de Uso** aparece uma vez, antes de escolher o @ e antes do tutorial. Sem aceitar, não dá para usar o app.
- O servidor guarda a versão aceita e a data (`profiles.termos_versao` e `termos_aceitos_em`).
- **Mudou algo importante nos termos?** Atualize a página e aumente `VERSAO_TERMOS` em `src/domain/termos.ts`: todos aceitam de novo depois de atualizar o app.

## Bloquear
- No perfil da pessoa, botão **"Bloquear"**, com confirmação. A pessoa não é avisada.
- A amizade e os pedidos entre os dois são apagados.
- Um não vê mais o outro, nos dois sentidos: busca, perfil, nível, conquistas, pontos e "Focando agora". Quem foi bloqueado vê "Não encontramos @fulano".
- Nenhum dos dois consegue pedir amizade ao outro.
- **Perfil → Pessoas bloqueadas** mostra a lista, com **"Desbloquear"**. Desbloquear não refaz a amizade.

## Denunciar
- No perfil da pessoa, botão **"Denunciar"**: motivo, texto opcional (até 500 letras) e a opção **"Bloquear também"**.
- Motivos: @ ofensivo, nome de foco ofensivo, incômodo, finge ser outra pessoa, menos de 13 anos e outro.
- Junto vai uma cópia do que aparecia na hora: o @, o foco em andamento e os nomes nas conquistas. Assim, trocar o nome depois não apaga a prova.
- Limite de 20 denúncias por dia. Repetir o mesmo motivo contra a mesma pessoa só atualiza a denúncia aberta.
- Ninguém lê denúncias pelo app.

## Como cuidar das denúncias (Bruno)
O app **não avisa** quando chega uma denúncia. Olhe pelo menos **uma vez por semana**, e todo dia durante o lançamento. Os comandos vão no **SQL Editor** do Supabase:

| Para | Comando |
| --- | --- |
| Ver as denúncias abertas | `select * from privado.denuncias_abertas;` |
| Tirar um @ ofensivo | `select privado.remover_username('nome');` |
| Esconder dos outros um nome de foco | `select privado.ocultar_foco('nome', 'nome do foco');` |
| Marcar como resolvida | `select privado.resolver_denuncia(12, 'o que foi feito');` |

- **@ removido:** ninguém pode usá-lo de novo, e a pessoa escolhe outro quando abrir o app.
- **Foco escondido:** só quem criou continua vendo. Para os amigos, "Focando agora" mostra "Foco", e a conquista some para os outros.
- **Suspender ou excluir a conta:** no painel, em **Authentication → Users**, abra o usuário. Excluir apaga tudo dele, inclusive as denúncias contra ele.
- **Menor de 13 anos:** confirme com a pessoa por e-mail e exclua a conta.

## Dados (migration `0016`)
- `bloqueios` e `denuncias`: fechadas para o app, que só usa as funções `bloquear_pessoa`, `desbloquear_pessoa`, `meus_bloqueios` e `denunciar`.
- Esquema `privado`: não é exposto pela API. Guarda os @ proibidos, os focos escondidos e as funções de moderação.
- As regras de acesso de `profiles`, `conquistas_obtidas` e `conquistas_foco` e a função `niveis_de` ignoram quem tem bloqueio com a pessoa logada. `progress` e `focos_ativos` já eram só para amigos.
- Se quem denunciou excluir a conta, a denúncia fica sem autor.

## No código
- Telas: `src/app/termos.tsx`, `src/app/(app)/denunciar.tsx` e `src/app/(app)/bloqueados.tsx`; botões em `usuario/[username].tsx`.
- `src/services/moderacao.ts`, `src/domain/termos.ts`, `src/domain/denuncia.ts`, `src/components/AceiteTermos.tsx` e `src/components/Opcao.tsx`.

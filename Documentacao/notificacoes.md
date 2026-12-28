# Notificações

O que o Foque avisa, com quais limites, e como ligar o envio pelo servidor. Entra na versão 1.1.0.

Para os pedidos de amizade dentro do app (o sino), ver [amizades.md](amizades.md). Para a contagem na tela bloqueada, ver [contagem-tela-bloqueada.md](contagem-tela-bloqueada.md).

## O que o app avisa

| Aviso | Quando | Começa | Limite | Quem envia |
| --- | --- | --- | --- | --- |
| **Fim do foco** | O tempo acabou com a tela bloqueada | Ligado | 1 por foco | O celular |
| **Lembrete para focar** | No horário escolhido (padrão 19:00, de 6h a 22h) | Desligado | Dia sim, dia não. Não toca no dia em que a pessoa já focou. Para depois de 7 lembretes sem abrir o app | O celular |
| **Pedidos de amizade** | Alguém pediu amizade ou aceitou o pedido | Ligado | 5 pedidos e 5 aceites por dia; 1 por pessoa. A recusa só aparece no sino | O servidor |
| **Amigos focando** | Um amigo começou a focar | Ligado | 2 por dia, com 4 h entre eles, das 8h às 22h, e nunca enquanto a pessoa foca | O servidor |

- "Por dia" nos avisos do servidor são as últimas 24 horas.
- Com vários amigos focando, vem **um aviso só**: "@ana e mais 3 amigos estão focando".
- O nome do foco não vai na notificação.
- Durante um foco, nada aparece por cima do cronômetro.
- O texto do fim do foco é neutro ("Abra o Foque para ver o resultado") porque quem desbloqueou e foi usar outro app perde o foco.

**Som do peixe:** durante o foco, quando chega um Ponto de Foco de um amigo, toca um som curto. Se chegam vários juntos, toca uma vez. Não toca com o celular no silencioso ou só vibrando, nem com a tela bloqueada, e não interrompe a música. Pode ser desligado.

## Onde aparece no app

- **Cartão "Quer que eu te avise?"** na aba Focar, uma vez só. Explica antes de o celular pedir a permissão. Conta nova só vê depois do primeiro foco. No Android 12 ou mais antigo não aparece, porque a permissão já vem dada.
- **Perfil → Notificações:** liga e desliga cada aviso e escolhe o horário do lembrete. Mostra como ligar se a permissão foi negada.
- **Aviso na hora certa:** no Android 12 ou mais novo, o aviso de fim do foco pode atrasar alguns minutos. A tela Notificações tem um atalho para liberar o alarme exato nas configurações do celular.
- As escolhas ficam no aparelho.

## Como funciona

- `src/domain/avisos.ts`: canais, horários e os dias do lembrete.
- `src/store/avisos.ts`: escolhas da pessoa.
- `src/services/notificacoes.ts`: permissão, agendamentos e registro do aparelho. `src/services/sons.ts`: som do peixe.
- `src/components/useNotificacoes.ts`: liga tudo para quem está logado e abre a tela certa ao tocar.
- **Migration `0019`:** tabela `aparelhos`, fila `privado.avisos_push` e os gatilhos em `amizades` e `focos_ativos`, com os limites. Um erro no aviso nunca impede o pedido de amizade nem o foco.
- **Função `enviar-avisos`** (`supabase/functions/`): busca a fila e envia pelo Firebase. O banco a chama com o `pg_net`, sem mandar dados. Quem chamar de fora só faz a fila andar mais cedo.
- Ao sair da conta ou excluí-la, o aparelho para de receber.
- O som é gerado por `scripts/gerar-som-peixe.js`.
- **Ao instalar módulos**, conferir o `package-lock.json`: o npm pode trazer junto `react-native-reanimated` e `react-native-worklets`, que o projeto não usa e que quebram o build. Se vierem, desfazer e instalar com `npm install <pacote>@<versão> --legacy-peer-deps`.

## Ligar o envio pelo servidor (Bruno)

Sem estes passos o app funciona, e só os avisos de amizade e de amigos focando não chegam.

1. **Firebase:** em [console.firebase.google.com](https://console.firebase.google.com), criar o projeto. Se aparecer a opção, usar o mesmo projeto do Google Cloud do login. O Google Analytics não é necessário.
2. **Registrar o app Android** no projeto com o pacote `com.attina.foque`. Registrar também `com.brunoattina.foque`, que é o app de desenvolvimento usado nos testes.
3. **Baixar o `google-services.json`** e salvar na pasta do projeto, ao lado do `app.json`. Ele não vai para o GitHub.
4. **Conta de serviço:** em Configurações do projeto → Contas de serviço → **Gerar nova chave privada**. O arquivo baixado é secreto: não colocar na pasta do projeto nem mandar para ninguém.
5. **Supabase → SQL Editor:** rodar a migration `0019_notificacoes.sql`.
6. **Supabase → Edge Functions → Secrets:** criar o segredo `FIREBASE_CONTA` e colar nele o conteúdo inteiro do arquivo do passo 4. Depois, apagar o arquivo.
7. **Supabase → Edge Functions → Deploy a new function → Via Editor:** nome `enviar-avisos`, colar `supabase/functions/enviar-avisos/index.ts` e publicar. Nas configurações da função, **desligar a verificação de JWT**.
8. **Supabase → SQL Editor:** `select privado.definir_endereco_push('https://SEU-PROJETO.supabase.co');`
9. **Play Console → Segurança dos dados:** marcar "IDs do dispositivo ou outros" (ver [publicacao.md](publicacao.md)).

O AAB precisa ser gerado **depois** do passo 3: o `google-services.json` entra no app durante o build, e o `npm run build:loja` para se ele faltar.

**Se um aviso não chegar:** os registros da função ficam em Edge Functions → `enviar-avisos` → Logs. As chamadas do banco ficam em `select * from net._http_response order by created desc limit 10;`.

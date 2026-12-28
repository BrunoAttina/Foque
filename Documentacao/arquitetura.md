# Arquitetura

## Stack
| Item | Versão / Detalhe |
| --- | --- |
| Expo SDK | `expo ~58.0.23` |
| React | `19.3.0` |
| React Native | `0.88.1` |
| Linguagem | TypeScript `~6.0.3` |
| Navegação | Expo Router (a adotar, ver [decisoes.md](decisoes.md)) |
| Estado | Zustand (a instalar) |
| Imagens | `expo-image`, para os GIFs animados do Foque (`assets/foque/`) |
| Armazenamento local | `expo-sqlite` (a instalar), para a fila de sessões offline |
| Backend | Supabase: Auth, banco Postgres e funções no servidor |
| Build nativo | Development build com `expo-dev-client` (não funciona no Expo Go) |
| Native gerado | `android/` e `ios/` são gerados (Continuous Native Generation) e não são versionados |

## Visão geral

```
Celular (app Expo)
 ├─ Telas (Expo Router)
 ├─ Regras de negócio (pontos e níveis, funções puras)
 ├─ Sessão ativa (Zustand: timer e estado)
 └─ Fila local de sessões (expo-sqlite, para funcionar offline)
        │  quando houver internet
        ▼
Supabase
 ├─ Auth (e-mail, Google, Apple)
 ├─ Banco Postgres (perfil, tarefas, sessões, progresso)
 ├─ Funções no servidor (calculam os pontos)
 └─ RLS: cada pessoa só acessa os próprios dados
```

## Camadas do app
- **Telas (`src/app/`):** rotas do Expo Router. Montam a interface e chamam as outras camadas. Não contêm regra de negócio.
- **Domínio (`src/domain/`):** regras puras, sem React e sem banco. Ex.: cálculo de pontos e de nível, mensagens. Fáceis de testar.
- **Dados (`src/services/`):** cliente do Supabase, fila offline com `expo-sqlite` e funções de acesso a tarefas, sessões e progresso.
- **Estado (`src/store/`):** sessão ativa e timer, com Zustand. Guarda o horário final da sessão, não só o contador, para o timer continuar correto se o app for fechado.
- **Componentes (`src/components/`):** elementos visuais reutilizáveis.

Estrutura prevista:
```
foque/
├── src/
│   ├── app/          # rotas (Expo Router)
│   ├── components/   # componentes visuais
│   ├── domain/       # regras puras: pontos, níveis
│   ├── services/     # Supabase, fila offline (expo-sqlite)
│   ├── store/        # estado da sessão (Zustand)
│   └── theme/        # tokens do design system (design.md)
├── modules/
│   └── foco-tela/    # módulo nativo local: bloqueio de tela vs. sair do app
├── assets/           # ícones e splash
├── Documentacao/     # esta documentação
└── app.json          # configuração Expo
```

A migração para o Expo Router já foi feita: o entry point é `expo-router/entry`, e `App.tsx` e `index.ts` foram removidos. Já existem `src/app/`, `src/domain/` e `src/store/`. As pastas `src/services/` e `src/components/` serão criadas quando forem necessárias.

## Fluxo de uma sessão
1. A pessoa inicia a sessão. O app guarda o horário de início e o horário final previsto.
2. Se ela sair do app, a sessão é cancelada e registrada com 0 pontos.
3. Se o tempo terminar sem interrupção, a sessão é concluída e gravada na fila local.
4. Quando houver conexão, a fila é enviada ao Supabase.
5. Uma função no servidor valida a sessão, calcula os pontos (1 por minuto completo) e atualiza o progresso.
6. O nível é derivado do total de pontos pela fórmula `15 × N × (N − 1)`, ver [requisitos.md](requisitos.md).

## Dados e estado
**Banco:** Supabase, com as tabelas previstas:

| Tabela | Campos principais | Quem acessa (RLS) | Status |
| --- | --- | --- | --- |
| `profiles` | id do usuário, `username` (@) único, `aparencia` (a foca em uso) | Qualquer usuário logado lê; cada um altera só o próprio @. A aparência só muda pela função `definir_aparencia` | Criada (`0001`); `aparencia` na `0006` |
| `passos_tutorial` | `user_id`, `passo`, `feito_em` | Só o dono lê; escrita só por `marcar_passo` | Criada (`0014`). Passos do tutorial que só o app percebe (abrir a Loja). O perfil ganhou `tutorial_visto_em`, `passos_dispensados_em` e `passos_recompensa_em`. Ver [tutorial.md](tutorial.md) |
| `pontos_de_amigos` | `remetente_id`, `destinatario_id`, `sessao_id`, `criado_em`, `visto`, `creditado` | Cada um vê os que deu e recebeu; escrita só por `enviar_ponto`, `receber_pontos` e `registrar_sessao` | Criada (`0013`), no lugar de `reacoes_foco` (`0012`). Pontos de Foco de amigos da Banquisa do Foco |
| `amizades` | `solicitante_id`, `destinatario_id`, `status` (pendente, aceita, recusada), `resposta_vista` | Cada um vê os pedidos em que participa; escrita só pelas funções de amizade | Criada (`0011`). Substitui `follows` (`0001`), que fica sem uso até ser apagada |
| `progress` | user_id, `pontos_totais` | O próprio usuário e quem o segue leem; só funções do servidor alteram | Criada (`0001`) |
| `tasks` | id, user_id (automático), nome, duração (5 a 120, de 5 em 5), `repete_diariamente`, `concluida_em` | Só o dono lê e altera | Criada (`0003`); repetição na `0009`; tempos na `0017` |
| `focus_sessions` | id (gerado no aparelho), user_id, tarefa, duração, início, fim, status, pontos | Só o dono lê; só a função `registrar_sessao` escreve | Criada (`0002`) |
| `focos_ativos` | `user_id` (chave), `tarefa`, `duracao_minutos`, `inicio`, `fim_previsto`, `atualizado_em` | O próprio usuário e quem o segue leem; só as funções `iniciar_foco`, `encerrar_foco` e `registrar_sessao` escrevem | Criada (`0004`) |
| `carteiras` | user_id, `moedas` | Só o dono lê; só as funções alteram | Criada (`0005`) |
| `loja_itens` | id, tipo, preço, ordem, ativo | Qualquer usuário logado lê | Criada (`0005`) |
| `compras` | user_id, item_id, preço pago | Só o dono lê; só `comprar_item` escreve | Criada (`0005`) |

As respostas do roteiro (profissão e rotina) entram em `profiles` ou numa tabela própria quando a tela de perguntas for feita.

Ao criar um usuário no Auth, um trigger (`criar_perfil_novo_usuario`) cria o perfil com o @ informado no cadastro e o progresso zerado. A função `username_disponivel` verifica se um @ está livre e pode ser chamada antes do login.

Regras de acesso: a chave pública do Supabase fica no app, e cada tabela tem RLS. A chave de serviço nunca vai para o app.

`bloqueios`, `denuncias` e o esquema interno `privado` (migration `0016`): ver [moderacao.md](moderacao.md).

**Migrations:** os arquivos em `supabase/migrations/` são aplicados em ordem, colando no SQL Editor do Supabase.

**Limite conhecido:** o horário da sessão vem do relógio do celular. Para o MVP, isso é aceitável. Uma pessoa que altere a hora do aparelho poderia ganhar pontos extras.

**Pendente:** como a fila é enviada e tratada em caso de erro (tentativas, duplicidade); as funções de pontos no Supabase, que serão criadas junto com o usuário.

## Configuração do Supabase
- Cliente em `src/services/supabase.ts`, conforme o guia do Expo. A sessão de login fica no aparelho, via `expo-sqlite/localStorage`.
- Variáveis em `.env.local` (fora do git): `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. O modelo fica em `.env.example`.
- Só a **publishable key** vai para o app. A secret key e a `service_role` nunca entram no código.

## Sessões, fila offline e pontos
1. Ao terminar (concluída ou cancelada), a sessão vai para a tabela `fila_sessoes` do SQLite do aparelho (`src/services/filaSessoes.ts`), com um UUID gerado no aparelho.
2. O app chama `registrar_sessao` no Supabase. Com sucesso, a sessão sai da fila. Sem conexão, ela fica e é reenviada ao entrar no app ou ao voltar para ele.
3. A função valida a sessão, calcula os pontos (1 por minuto completo, só se concluída) e soma em `progress`. Reenviar o mesmo UUID não soma de novo.
4. Os pontos mostrados no app são os do servidor mais os das sessões concluídas ainda na fila (`src/services/sincronizacao.ts`).

Validações no servidor: duração de 1 a 240 min; fim não pode estar no futuro (5 min de tolerância); início de no máximo 48 h atrás; sessão concluída precisa durar pelo menos a duração da tarefa (5 s de tolerância) e não pode se sobrepor a outra sessão concluída. Sessões rejeitadas por dado inválido são descartadas da fila.

## Tarefas
- `src/store/tarefas.ts` busca as tarefas no Supabase ao entrar no app e guarda uma cópia no aparelho (Zustand `persist` sobre o `localStorage` do `expo-sqlite`). A cópia guarda o id do dono, para não aparecer em outra conta.
- Sem conexão, a lista salva continua disponível para focar. Criar e remover tarefas exige conexão, e o app avisa quando falha.

## Status "Focando agora"
- Tabela `focos_ativos`, uma linha por usuário (migration `0004`). `iniciar_foco` faz upsert com `inicio = now()` do servidor; `encerrar_foco` apaga; `registrar_sessao` também apaga, por garantia.
- Linha com `fim_previsto` no passado conta como encerrada. As consultas filtram `fim_previsto > now()`.
- Contrato em `src/services/focoAtivo.ts`. `src/store/sessao.ts` publica ao iniciar e encerra ao concluir ou cancelar; sair da conta também encerra. Tudo em segundo plano.
- A aba Amigos recarrega a lista ao abrir e a cada 30 s. O tempo decorrido e o restante são calculados no aparelho de quem vê.
- Detalhes em [status-de-foco.md](status-de-foco.md).

### Banquisa do Foco
- Na tela da sessão, `useCenaBanquisa` (`src/components/banquisa/`) usa a mesma lista (`listarFocandoAgora`) a cada 20 s, junta os níveis (`niveis_de`) e os Pontos de Foco recebidos (`receber_pontos`). A lógica de quem entra e sai fica em `src/domain/banquisa.ts` (funções puras).
- Arte em `assets/banquisa/` (WebP animado, ~7 MB). Pontos de amigos na tabela `pontos_de_amigos` (migration `0013`); `registrar_sessao` só os soma numa sessão concluída. O foco ativo guarda o `sessao_id`.
- Detalhes em [banquisa-do-foco.md](banquisa-do-foco.md).

## Autenticação no app
- `src/store/auth.ts` ouve as mudanças de login do Supabase e guarda a sessão e o perfil (@).
- `src/app/_layout.tsx` usa `Stack.Protected` para mostrar entrar/cadastro (sem login), termos (sem o aceite atual), escolher-nome (logado sem @) ou o grupo `(app)` (logado com @).
- `src/services/auth.ts` concentra as chamadas ao Supabase Auth e traduz os erros para mensagens em português.
- `src/services/falhas.ts` escolhe a mensagem quando algo dá errado em qualquer serviço: "Verifique sua conexão" só aparece se o pedido nem chegou ao servidor. Se o servidor respondeu com erro, o app diz que o problema foi do nosso lado. Serviços novos devem usar `mensagemDeFalha`.

## Loja e moedas
- Cada ponto ganho em `registrar_sessao` soma 1 moeda em `carteiras`. A compra é feita pela função `comprar_item`, em uma transação.
- `src/services/loja.ts` e `src/store/loja.ts` guardam saldo, itens e compras, com cópia no aparelho. São recarregados junto com os pontos.
- Detalhes em [loja.md](loja.md).

### Histórico de focos
- Lê a tabela `focus_sessions` (migration `0002`), que já guardava cada sessão. Mostra só as concluídas (`status = 'concluida'`), ordenadas por `fim`, 30 por página.
- Antes de carregar, envia a fila offline, para as sessões concluídas sem internet aparecerem.
- `src/services/sessoes.ts` (`listarFocosRealizados`) e `src/domain/historico.ts` (agrupamento por dia e textos de data).

## Aparência do Foque
- Catálogo e estados em `src/domain/aparencias.ts`; mapa de GIFs em `src/components/imagensFoque.ts`; arquivos em `assets/foque/<aparência>/<estado>.gif`.
- O nível de foco é público: a função `niveis_de(p_ids)` (migration `0007`) devolve só o nível, sem os pontos. A conta repete a de `src/domain/pontos.ts`; se a fórmula mudar, mudar nos dois.
- A aparência em uso também fica no servidor (`profiles.aparencia`, migration `0006`), para aparecer como foto de perfil para os outros. `useSincronizarAparencia()` mantém aparelho e servidor iguais.
- A escolha fica em `src/store/aparencia.ts` (Zustand `persist` sobre o `localStorage` do `expo-sqlite`), por id de usuário. `useAparenciaAtual()` devolve a aparência da conta logada, ou a padrão.
- Detalhes em [aparencia-foque.md](aparencia-foque.md).

## Comandos úteis
- `npx expo start`: servidor de desenvolvimento
- `npx expo run:android` / `npx expo run:ios`: build de desenvolvimento
- `npx expo install <pacote>`: instalar dependências compatíveis com o SDK
- `npx tsc --noEmit`: checagem de tipos
- `npx expo-doctor`: diagnóstico de configuração

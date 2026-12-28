# Banquisa do Foco

> **Status:** implementado (2026-12-02). Os **Pontos de Foco de amigos** (migration `0013_pontos_de_amigos.sql`, aplicada) substituíram as reações "Força!" da `0012`.

Na tela da **sessão de foco** (a do temporizador), uma pequena cena animada com cara de jogo mostra a foca do usuário e as focas dos **amigos que estão focando agora**, juntas num bloco de gelo flutuante, a "banquisa". Cada foca faz uma animação ligada à tarefa dela. Tocar numa foca mostra o que ela está focando.

Objetivo: dar a sensação de "focar junto" e mais interação social, sem virar distração.

---

## 1. Visual

### Câmera (decidido em 2026-11-30)
- Inclinada **50° em relação ao chão** (40° fora da vertical): vista de cima, mas mostrando o corpo, a barriga e a carinha das focas.
- **Perspectiva leve** (campo de visão de 35°): as focas do fundo ficam um pouco menores, sem distorcer.
- Focas sempre **viradas um pouco para a câmera** (três quartos de frente), nunca de costas.
- Câmera **parada**. O gelo e as focas sobem e descem bem devagar (1,5 ponto, ciclo de 7 s), como se a banquisa boiasse. A água fica parada.

### Técnica: "falso 3D" / 2,5D (decidido em 2026-11-30)
- As focas e os objetos são **imagens animadas já desenhadas no ângulo de 50°** (WebP animado).
- O app só posiciona as focas no cenário e desenha as da frente por cima das de trás (ordem pela posição vertical).
- Não roda 3D no celular: mais leve, menor e gasta menos bateria.

### Onde fica (decisão 1, 2026-12-02)
- **No lugar do mascote.** A ordem da tela é: nome da tarefa, cronômetro (com o anel de progresso), fala do Foque, a cena, o cartão **"Pontos dos amigos"** e, no fim, as regras e o botão "Desistir".
- A cena ocupa **sempre a largura toda** (proporção da janela 1040 × 700, cerca de 3:2). A **tela inteira rola** quando o conteúdo não cabe (celular pequeno ou muitos pontos recebidos); as regras e o "Desistir" ficam no final do conteúdo, não fixos.

### Não distrair (decisão 5, 2026-12-02)
- **Sem som.** Movimentos calmos.
- Ocupa **só parte da tela**.
- **Botão para esconder** (ícone de olho riscado, no canto da cena). Escondida, volta o mascote de sempre e aparece o botão **"Ver a banquisa · N focando"** abaixo da barra de progresso. O app **lembra a escolha** no aparelho.

### O cenário
- A **banquisa**: bloco de gelo com a espessura aparecendo na frente, água animada ao redor (ladrilhos que repetem sem emenda), pedrinhas de gelo e flocos.
- Um **peixinho pula** na água de vez em quando (a cada 9 a 18 s).
- A **foca do usuário** fica no centro (cantinho 0); as dos amigos ficam em 12 "cantinhos de foco" ao redor.

---

## 2. Quem aparece
- **A foca do usuário**, sempre, com a aparência que ele usa e a animação da tarefa dele.
- **Os amigos que estão focando agora**, com a aparência de cada um. Só amigos (mesma regra do "Focando agora").
- **Até 12 focas de amigos.** Passando disso, aparece **"+3 focando"** (com o número que faltar) no canto da cena. Quando um cantinho vaga, o próximo amigo entra deslizando.
- Os cantinhos são ocupados alternando os lados e misturando frente e fundo, para a cena ficar equilibrada com poucas focas. Cada amigo **mantém o cantinho** enquanto estiver focando.
- Aparências que não existem na arte da banquisa aparecem como a Clássica.
- **Ninguém focando:** só a foca do usuário, e o Foque troca a fala por uma destas: *"Sozinha no gelo hoje. Chama um amigo! 🧊"*, *"Banquisa vazia. Foco em bando é mais gostoso. 🐟"* ou *"Só eu e você no gelo. Melhor: zero distração. 👀"*.

### Atualização
- A lista de quem está focando (e os Pontos de Foco recebidos) é buscada **a cada 20 segundos** enquanto a tela da sessão está aberta, também com a cena escondida (para o contador "N focando" e os pontos).
- Com a tela bloqueada, não busca nada; ao voltar, busca na hora.
- Se a busca falhar (sem internet), a cena fica como está: ninguém "cai na água" por falta de conexão.
- Os tempos restantes são contados no aparelho entre uma busca e outra.

---

## 3. Animações das focas

### Focando (por tipo de tarefa)
As mesmas palavras do emoji da tarefa (`emojiDaTarefa`) escolhem a animação (`animacaoDaTarefa`, em `src/domain/banquisa.ts`):

| Palavras no nome do foco | Animação | Objeto |
| --- | --- | --- |
| ler, leitura, livro | Lendo | Livro |
| cod…, program…, dev… | Digitando | Notebook |
| estud…, prova, aula, curso, escrev…, redaç… | Escrevendo | Caderno e lápis |
| exerc…, trein…, academia, corr… | Se exercitando | Halter |
| medit…, respir… | Meditando | Almofada |
| Outros | Focando (genérico) | Prancheta |

### Vida na cena
- As focas dos amigos, de vez em quando (a cada 14 a 32 s), dão alguns **passinhos** para um lado e voltam ao cantinho. A foca do usuário fica parada no centro.
- As focas ficam viradas para o meio da banquisa (as da esquerda são espelhadas).

### Entrar e sair
| Momento | Animação |
| --- | --- |
| Amigo começa a focar | Chega **deslizando de barriga** de fora do gelo até o cantinho (1,6 s) |
| Amigo conclui o foco | **Comemora** (4,5 s) e some aos poucos |
| Amigo desiste ou sai do app | **Escorrega e cai na água** (1,25 s) |

- Quem já estava focando quando a tela abriu aparece direto no cantinho, sem deslizar.
- A conclusão é percebida pelo relógio do aparelho (o fim previsto passou) ou porque o amigo sumiu da lista perto do fim previsto (folga de 5 s). Se sumiu antes, conta como desistência.
- As animações que tocam uma vez (cair na água, peixinho) são escondidas pelo app quando acabam, para não depender de o aparelho respeitar o "toca uma vez" do arquivo.

---

## 4. Interação

### Tocar numa foca: balão
- Um balão aparece **ao lado da foca** (do lado do centro da cena; se não couber, em cima ou embaixo) com:
  - **@ da pessoa** e **nível**: *"@blambaa · Nv.3"*;
  - **o que está focando**, com o emoji: *"📖 Ler um livro"*;
  - **tempo restante**: *"faltam 12 min"* (ou *"Concluiu o foco! 🎉"* / *"Saiu do foco. 💦"* durante a saída);
  - botão **"Dar +1 ponto 🐟"**.
- Some sozinho depois de **8 segundos**, tocando de novo na mesma foca ou tocando fora das focas. Só um balão aberto por vez.
- Na foca do próprio usuário: *"Você · Nv.X"*, a tarefa e o tempo restante, sem botão.
- **Sem "Ver perfil"** (decisão de 2026-12-02): abrir outra tela no meio do foco tiraria a pessoa da sessão. O perfil dos amigos continua na aba Amigos.

### Pontos de Foco de amigos (no lugar da "Força!", 2026-12-02)
Quem está focando pode **dar +1 Ponto de Foco** para um amigo que está focando junto.

**Regras**
- **Só entre amigos** e **os dois precisam estar focando** naquele momento.
- **Uma vez para cada amigo a cada foco de quem recebe.** O limite vale para o foco de quem **recebe**, não de quem dá: se quem deu desistir, começar outro foco e tentar dar ponto de novo para a mesma pessoa (que continua no mesmo foco), o servidor recusa ("repetido") e o balão mostra *"Já deu ponto neste foco ✓"*, sem outro aviso. Só no **próximo foco de quem recebe** dá para mandar de novo.
- Quem recebe **só ganha o ponto se concluir o próprio foco**. Se desistir ou sair do app, os pontos recebidos naquele foco não valem.
- **O foco de quem deu não importa:** se quem deu desistir ou sair do app, o ponto que ele já deu continua valendo para quem recebeu.
- O ponto **soma à recompensa final** do foco: um foco de 30 min com 2 pontos de amigos vale **32 pontos**. Como todo ponto, cada um vale também **1 moeda**.
- Ele entra no histórico, no nível e nas conquistas como qualquer ponto do foco.

**Dar o ponto**
- **Tocar** numa foca de amigo e depois em **"Dar +1 ponto 🐟"** no balão, ou **tocar e segurar** na foca, envia na hora.
- Um peixinho sobe da foca do amigo, e o botão vira **"Ponto enviado ✓"**.
- Mensagens de erro: *"Esse foco já acabou."*, *"Só dá para enviar pontos para amigos."*, *"Você precisa estar focando para enviar pontos."*, *"Seu amigo precisa atualizar o app para receber pontos."* (app antigo, que não manda o id da sessão).

**Receber o ponto**
- Aviso discreto **dentro do app**, no topo da tela do foco: *"@teste te deu +1 ponto de foco!"*, com o peixinho, por 4 segundos (um de cada vez). Um peixinho também sobe da sua foca. Com um som curto, se o celular não estiver no silencioso (ver [notificacoes.md](notificacoes.md)). Sem notificação push. Aparece mesmo com a cena escondida.
- O cronômetro passa a mostrar a recompensa com os pontos dos amigos: *"+31 pts ao final"*.
- **Cartão "Pontos dos amigos"** logo abaixo da cena (ou do mascote, se ela estiver escondida), com os pontos recebidos **neste foco**:
  - título com o peixinho e um **contador** (bolinha laranja, *"+2"*);
  - o lembrete *"Conclua o foco para ganhar este ponto."* (ou *"estes 2 pontos"*);
  - uma linha por ponto, do mais novo para o mais antigo: a **carinha da foca** de quem deu (a aparência dele), o **@**, *"te deu +1 ponto de foco 🐟"* e há quanto tempo (*"agora mesmo"*, *"há 3 min"*);
  - o que acabou de chegar fica **destacado em verde** por 15 segundos;
  - sem pontos, o cartão fica numa linha só: *"Pontos dos amigos · nenhum ainda"*;
  - com muitos pontos, o cartão cresce e a tela rola.
- Na **tela de resultado** (foco concluído), os ganhos já incluem esses pontos, com a linha *"🐟 Inclui +2 pts que seus amigos te deram"*.
- Pontos que chegam depois que o foco de quem recebe acabou não aparecem nem valem.

---

## 5. Para depois
- **Acessórios da loja** (chapéu, óculos) aparecendo nas focas da cena.
- **Cenários desbloqueáveis** (iglu, aurora boreal, noite estrelada) como itens da loja.
- Atualização em **tempo real** (Supabase Realtime) no lugar dos 20 s.
- Arte da banquisa para as aparências novas da pasta de artes (funk, kpop, maromba, pop, punk, rock, sertanejo), quando entrarem na loja.

---

## 6. Arte (decisão 3: gerada no projeto arte-foque)
A arte vem de `C:\Projetos-2026\arte-foque\banquisa\` (gerada por código; ver o `LEIA-ME.txt` de lá) e foi copiada para `assets/banquisa/`:

| Item | Arquivos |
| --- | --- |
| Focas | `focas/<aparencia>/<animacao>.webp`: 5 aparências (padrao, bebe, careca, ninja, princesa) × 11 animações (parada, andando, 6 de focando, comemorando, deslizando, caindo-na-agua). WebP animado, 256 × 256, transparente, 12 quadros por segundo. |
| Ponto de apoio | Onde a barriga toca o gelo: **x = 128, y = 224**, igual em todas. A arte olha para a esquerda; para a direita, o app espelha. |
| Cenário | `cenario/banquisa.png` (1200 × 800), `agua.webp` (512 × 512, repete sem emenda), `peixe-pulando.webp` (toca uma vez), `peixe-reacao.png` (96 × 96, usado no Ponto de Foco de amigo), `enfeites/` (pedrinhas e floco). |
| Cantinhos | Os 13 pontos de apoio (em pixels da `banquisa.png`) e a escala de cada um pela perspectiva, de `cenario/cantinhos.json`, copiados para `CANTINHOS` em `src/domain/banquisa.ts`. |

Tamanho: cerca de 7 MB no app (cada WebP fica abaixo de 200 KB).

**Janela:** o app mostra só a parte `x 90–1130`, `y 70–770` do cenário (corta o céu vazio e um pouco das laterais), para as focas ficarem maiores.

---

## 7. Banco de dados (migration `0013_pontos_de_amigos.sql`)
A `0013` apagou a tabela e as funções da "Força!" (`0012`), que só tinham dados de teste.

| Objeto | O quê |
| --- | --- |
| `focos_ativos.sessao_id` | Id da sessão em andamento, o mesmo que o app manda depois para `registrar_sessao`. É o que liga o ponto recebido ao foco que será concluído. |
| `iniciar_foco(p_tarefa, p_duracao_minutos, p_sessao_id)` | Agora recebe também o id da sessão (opcional, para apps antigos). |
| Tabela `pontos_de_amigos` | `remetente_id`, `destinatario_id`, `sessao_id` (da sessão de quem recebe), `criado_em`, `visto`, `creditado`. Única por (remetente, destinatário, sessão). RLS: cada um vê os que deu e os que recebeu; escrita só pelas funções. |
| `enviar_ponto(p_destinatario)` | Os dois precisam estar focando e ser amigos. Devolve `'enviado'` ou `'repetido'`. Erros: 42501 (não são amigos), 22023 (quem recebe não está focando), P0001 (quem dá não está focando), P0002 (app de quem recebe sem o id da sessão). |
| `receber_pontos()` | Devolve os pontos novos do foco atual de quem chama (`id`, `username`, `aparencia`, `criado_em`) e marca todos os não vistos como vistos. |
| `registrar_sessao(...)` | Numa sessão **concluída**, soma 1 ponto por linha de `pontos_de_amigos` daquela sessão e marca como `creditado`. Os pontos (e as moedas) entram no total da sessão. Desistência: nada é creditado. |

---

## 8. No código
| Arquivo | O quê |
| --- | --- |
| `src/domain/banquisa.ts` | Funções puras: cantinhos, janela, animação pela tarefa, `atualizarCena` (quem entra, quem sai e por quê, "+N"), `avancarCena`, posições na tela, textos. |
| `src/components/banquisa/useCenaBanquisa.ts` | Busca os amigos focando e os pontos recebidos a cada 20 s (e soma os pontos na sessão), os níveis, e avança a cena a cada 0,5 s. |
| `src/components/banquisa/CenaBanquisa.tsx` | A cena: água, gelo com balanço, enfeites, peixinho, focas, balão, "+N focando" e o botão de esconder. Dá os pontos. |
| `src/components/banquisa/FocaNaCena.tsx` | Uma foca: sombra, arte, chegada deslizando, passinhos, saída, peixinho do ponto e a área de toque. |
| `src/components/banquisa/BalaoFoca.tsx` | O balão ao tocar numa foca. |
| `src/components/banquisa/AvisoPonto.tsx` | O aviso "@x te deu +1 ponto de foco!" de quem recebe. |
| `src/components/banquisa/ListaPontos.tsx` | O cartão "Pontos dos amigos" com os pontos recebidos neste foco, abaixo da cena. |
| `src/components/banquisa/imagensBanquisa.ts` | Os `require` de toda a arte. |
| `src/services/pontosDeAmigos.ts` | `enviarPonto` e `receberPontos`. |
| `src/store/sessao.ts` | `pontosDeAmigos` do foco em andamento; entram nos ganhos só na conclusão. |
| `src/store/banquisa.ts` | Cena escondida ou não (fica no aparelho). |
| `src/app/(app)/sessao.tsx` | Tela que rola: cronômetro, fala, cena na largura toda (ou o mascote, escondida), pontos dos amigos e, no fim, regras e "Desistir". |

---

## 9. Tarefas
| # | Tarefa | Situação |
| --- | --- | --- |
| T1 | Dados da cena (amigos focando, nível, aparência, 12 + "+N", a cada 20 s) | Feito |
| T2 | Categoria da tarefa → animação | Feito |
| T3 | Layout da cena (cantinhos, profundidade, escala) | Feito |
| T4 | Componente da cena | Feito, já com a arte final |
| T5 | Balão de fala | Feito (sem "Ver perfil") |
| T6 | Ninguém focando | Feito |
| T7 | Animações de entrar e sair | Feito |
| T8 | Arte final | Feito |
| T9 | Reações — banco | Feito. Virou Pontos de Foco de amigos (`0013`, aplicada). |
| T10 | Reações — app | Feito (Pontos de Foco de amigos). |
| T11 | Desempenho e bateria | Animações nativas e sem busca com a tela bloqueada. Falta testar com 12 focas num celular simples. |
| T12 | Documentação e testes com @teste e @blambaa | Feito no emulador: cena, balão, chegada, queda na água, esconder e mostrar, e os Pontos de Foco de amigos: recebido no app (aviso, "+31 pts ao final", cartão), dado ao segurar a foca ("Ponto enviado ✓"), creditado no foco concluído (15 min + 1 = 16 pontos), não creditado na desistência, "repetido" na segunda vez, e recusado para quem não está focando. Falta ver a tela de resultado com os pontos dos amigos. |

---

## 10. Decisões
1. **Onde fica:** no lugar do mascote, acima do relógio (2026-12-02).
2. **Técnica:** falso 3D (2,5D) (2026-11-30).
3. **Arte:** gerada por código no projeto arte-foque, no formato combinado (2026-12-02).
4. **Reações:** entram na primeira versão (2026-12-02). No mesmo dia, a "Força!" virou **+1 Ponto de Foco** que só vale se quem recebe concluir o foco.
5. **Não distrair:** sem som, só parte da tela, botão para esconder que o app lembra (2026-12-02).

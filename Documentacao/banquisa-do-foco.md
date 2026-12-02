# Banquisa do Foco

> **Status:** implementado (2026-12-02), com a migration `0012_reacoes_forca.sql` aplicada no Supabase.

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
- **No lugar do mascote.** A ordem da tela é: nome da tarefa, cronômetro (com o anel de progresso), fala do Foque, a cena, o cartão **"Força dos amigos"** e, no fim, as regras e o botão "Desistir".
- A cena ocupa **sempre a largura toda** (proporção da janela 1040 × 700, cerca de 3:2). A **tela inteira rola** quando o conteúdo não cabe (celular pequeno ou muitas reações); as regras e o "Desistir" ficam no final do conteúdo, não fixos.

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
- A lista de quem está focando (e as reações recebidas) é buscada **a cada 20 segundos** enquanto a tela da sessão está aberta, também com a cena escondida (para o contador "N focando" e as reações).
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
  - botão **"Força! 🐟"**.
- Some sozinho depois de **8 segundos**, tocando de novo na mesma foca ou tocando fora das focas. Só um balão aberto por vez.
- Na foca do próprio usuário: *"Você · Nv.X"*, a tarefa e o tempo restante, sem botão.
- **Sem "Ver perfil"** (decisão de 2026-12-02): abrir outra tela no meio do foco tiraria a pessoa da sessão. O perfil dos amigos continua na aba Amigos.

### Reações "Força! 🐟" (decisão 4: entram nesta versão)
- **Tocar** numa foca de amigo e depois em **"Força! 🐟"** no balão, ou **tocar e segurar** na foca, manda a reação na hora.
- Um peixinho sobe da foca do amigo, e o botão vira **"Força enviada ✓"**.
- Quem recebe vê um aviso discreto **dentro do app**, no topo da tela do foco: *"@teste mandou força!"*, com o peixinho, por 4 segundos (um de cada vez). Um peixinho também sobe da foca dele. Sem notificação push.
- O aviso aparece mesmo com a cena escondida.
- **Cartão "Força dos amigos"** logo abaixo da cena (ou do mascote, se ela estiver escondida), com as reações recebidas **neste foco**:
  - título com o peixinho e um **contador** (bolinha laranja com o número);
  - uma linha por reação, da mais nova para a mais antiga: a **carinha da foca** de quem mandou (a aparência dele), o **@**, *"mandou força! 🐟"* e há quanto tempo (*"agora mesmo"*, *"há 3 min"*);
  - a reação que acabou de chegar fica **destacada em verde** por 15 segundos;
  - sem reações, o cartão fica numa linha só: *"Força dos amigos · nenhuma ainda"*;
  - com muitas reações, o cartão cresce e a tela rola.
- **Limite:** uma reação por amigo a cada sessão de foco dele (o servidor garante). Mandar de novo na mesma sessão não gera outro aviso.
- Reações que chegam depois que o foco de quem recebe acabou não aparecem (o aviso só faz sentido durante o foco).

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
| Cenário | `cenario/banquisa.png` (1200 × 800), `agua.webp` (512 × 512, repete sem emenda), `peixe-pulando.webp` (toca uma vez), `peixe-reacao.png` (96 × 96), `enfeites/` (pedrinhas e floco). |
| Cantinhos | Os 13 pontos de apoio (em pixels da `banquisa.png`) e a escala de cada um pela perspectiva, de `cenario/cantinhos.json`, copiados para `CANTINHOS` em `src/domain/banquisa.ts`. |

Tamanho: cerca de 7 MB no app (cada WebP fica abaixo de 200 KB).

**Janela:** o app mostra só a parte `x 90–1130`, `y 70–770` do cenário (corta o céu vazio e um pouco das laterais), para as focas ficarem maiores.

---

## 7. Banco de dados (migration `0012_reacoes_forca.sql`)
| Objeto | O quê |
| --- | --- |
| Tabela `reacoes_foco` | `remetente_id`, `destinatario_id`, `foco_inicio` (início da sessão de quem recebe, de `focos_ativos`), `criada_em`, `vista`. Única por (remetente, destinatário, `foco_inicio`). RLS: cada um vê as que mandou e as que recebeu; escrita só pelas funções. |
| `mandar_forca(p_destinatario)` | Só entre amigos e só se a pessoa está focando agora. Devolve `'enviada'` ou `'repetida'`. Erros: 42501 (não são amigos), 22023 (não está focando). |
| `receber_forcas()` | Devolve as reações novas do foco atual de quem chama (`id`, `username`, `criada_em`) e marca todas as não vistas como vistas. O app busca em seguida a aparência de quem mandou (`profiles`), para a carinha no cartão. |

---

## 8. No código
| Arquivo | O quê |
| --- | --- |
| `src/domain/banquisa.ts` | Funções puras: cantinhos, janela, animação pela tarefa, `atualizarCena` (quem entra, quem sai e por quê, "+N"), `avancarCena`, posições na tela, textos. |
| `src/components/banquisa/useCenaBanquisa.ts` | Busca os amigos focando e as reações a cada 20 s, os níveis, e avança a cena a cada 0,5 s. |
| `src/components/banquisa/CenaBanquisa.tsx` | A cena: água, gelo com balanço, enfeites, peixinho, focas, balão, "+N focando" e o botão de esconder. Manda as reações. |
| `src/components/banquisa/FocaNaCena.tsx` | Uma foca: sombra, arte, chegada deslizando, passinhos, saída, peixinho da reação e a área de toque. |
| `src/components/banquisa/BalaoFoca.tsx` | O balão ao tocar numa foca. |
| `src/components/banquisa/AvisoForca.tsx` | O aviso "@x mandou força!" de quem recebe. |
| `src/components/banquisa/ListaForcas.tsx` | O cartão "Força dos amigos" com as reações recebidas neste foco, abaixo da cena. |
| `src/components/banquisa/imagensBanquisa.ts` | Os `require` de toda a arte. |
| `src/services/reacoes.ts` | `mandarForca` e `receberForcas`. |
| `src/store/banquisa.ts` | Cena escondida ou não (fica no aparelho). |
| `src/app/(app)/sessao.tsx` | Tela que rola: cronômetro, fala, cena na largura toda (ou o mascote, escondida), reações e, no fim, regras e "Desistir". |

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
| T9 | Reações — banco | Feito (`0012`, aplicada) |
| T10 | Reações — app | Feito |
| T11 | Desempenho e bateria | Animações nativas e sem busca com a tela bloqueada. Falta testar com 12 focas num celular simples. |
| T12 | Documentação e testes com @teste e @blambaa | Feito no emulador: cena, balão, chegada, queda na água, esconder e mostrar, e as reações nos dois sentidos (aviso "@teste mandou força!", "Força enviada ✓" ao segurar a foca, segunda reação na mesma sessão volta "repetida"). |

---

## 10. Decisões
1. **Onde fica:** no lugar do mascote, acima do relógio (2026-12-02).
2. **Técnica:** falso 3D (2,5D) (2026-11-30).
3. **Arte:** gerada por código no projeto arte-foque, no formato combinado (2026-12-02).
4. **Reações:** entram na primeira versão (2026-12-02).
5. **Não distrair:** sem som, só parte da tela, botão para esconder que o app lembra (2026-12-02).

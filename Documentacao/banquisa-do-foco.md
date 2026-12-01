# Banquisa do Foco

> **Status:** planejado. Nada disto está no código ainda.
> As decisões em aberto (seção 8) precisam ser respondidas antes de algumas tarefas.

Na tela da **sessão de foco** (a do temporizador), uma pequena cena animada com cara de jogo mostra a foca do usuário e as focas dos **amigos que estão focando agora**, juntas num bloco de gelo flutuante, a "banquisa". Cada foca faz uma animação ligada à tarefa dela. Tocar numa foca mostra o que ela está focando.

Objetivo: dar a sensação de "focar junto" e mais interação social, sem virar distração.

---

## 1. Visual

### Câmera (decidido em 2026-11-30)
- Inclinada **50° em relação ao chão** (40° fora da vertical): vista de cima, mas mostrando o corpo, a barriga e a carinha das focas.
- **Perspectiva leve** (equivalente a um campo de visão de ~35°): as focas do fundo ficam um pouco menores, sem distorcer.
- Focas sempre **viradas um pouco para a câmera** (três quartos de frente), nunca de costas.
- Câmera **parada**. No máximo um balanço bem lento, como se a banquisa boiasse.

### Técnica: "falso 3D" / 2,5D (decidido em 2026-11-30)
- As focas e os objetos são **imagens animadas já desenhadas (ou renderizadas em 3D) no ângulo de 50°**, como as GIFs atuais do Foque.
- O app só posiciona e move as focas pelo cenário e desenha as da frente por cima das de trás (ordem pela posição vertical).
- Não roda 3D no celular: mais leve, menor e gasta menos bateria. Se um dia vier 3D de verdade, as regras desta página continuam valendo; só troca o desenho.

### O cenário
- A **banquisa**: um bloco de gelo com bordas e água ao redor, mais alguns enfeites (flocos, um peixinho pulando de vez em quando).
- A **foca do usuário** fica no centro; as dos amigos ficam em "cantinhos de foco" ao redor.

---

## 2. Quem aparece
- **A foca do usuário**, sempre, com a aparência que ele usa.
- **Os amigos que estão focando agora**, com a aparência de cada um. Só amigos (mesma regra do "Focando agora": quem não é amigo não aparece).
- **Até 12 focas de amigos** na cena. Passando disso, aparece um aviso **"+3 focando"** (com o número que faltar).
- **Ninguém focando:** só a foca do usuário, com uma fala do Foque, por exemplo: *"Sozinha no gelo hoje. Chama um amigo!"*

### Atualização
- A lista de quem está focando é buscada **a cada 20 segundos** enquanto a tela da sessão está aberta (decidido; tempo real fica para depois).
- Os tempos restantes são contados no aparelho entre uma busca e outra, como já acontece no "Focando agora".

---

## 3. Animações das focas

### Focando (por tipo de tarefa)
O app já escolhe um emoji pelo nome do foco (`emojiDaTarefa`, em `src/domain/tarefas.ts`). As mesmas categorias escolhem a animação e o objeto:

| Categoria (pelo nome do foco) | Animação | Objeto |
| --- | --- | --- |
| Ler, leitura, livro | Lendo | Livro |
| Codar, programar | Digitando | Notebook |
| Estudar, prova, aula, curso | Escrevendo | Caderno |
| Exercício, treino, academia, correr | Se exercitando | Halteres |
| Meditar, respirar | Meditando | Almofada |
| Outros | Focando (genérico) | Objeto genérico |

### Vida na cena
- As focas ficam no cantinho delas e, de vez em quando, dão alguns passinhos, mexem a cabeça e voltam. Movimento **calmo**, sem som.

### Entrar e sair (sugestão aprovada)
| Momento | Animação |
| --- | --- |
| Amigo começa a focar | Chega **deslizando de barriga** no gelo até o cantinho |
| Amigo conclui o foco | **Comemora** e sai (ou dá um mergulho) |
| Amigo desiste ou sai do app | **Escorrega e cai na água** ("o gelo quebrou") |

Como a lista atualiza a cada 20 s, a entrada e a saída aparecem na busca seguinte.

---

## 4. Interação

### Tocar numa foca: balão de fala (sugestão aprovada, mais rico)
- Um balão aparece em cima da foca com:
  - **@ da pessoa**, **nível** e **o que está focando**, com o emoji: *"@blambaa · Nv.3 · 📖 Lendo um livro"*;
  - **tempo restante**: *"faltam 12 min"*;
  - botão **"Ver perfil"**.
- O balão some sozinho depois de alguns segundos ou com outro toque. Só um balão aberto por vez.
- Na foca do próprio usuário, o balão mostra a tarefa dele e o tempo restante.

### Reações entre amigos (sugestão aprovada)
- **Tocar e segurar** numa foca de amigo abre a opção de mandar um **"Força!" com um peixinho** 🐟.
- O amigo recebe uma notificação discreta **dentro do app** (sem push), por exemplo, na própria tela de foco dele: *"@teste mandou força! 🐟"*.
- Limite para não virar spam: **uma reação por amigo a cada sessão de foco dele** (a definir na implementação).
- Precisa de dado novo no banco (tabela de reações e uma função para enviar), com as mesmas regras de amizade.

---

## 5. Para depois (sugestão 8, guardada)
- **Acessórios da loja** (chapéu, óculos) aparecendo nas focas da cena.
- **Cenários desbloqueáveis** (iglu, aurora boreal, noite estrelada) como itens da loja.
- Atualização em **tempo real** (Supabase Realtime) no lugar dos 20 s.
- 3D de verdade, se a versão 2,5D fizer sucesso.

---

## 6. Arte necessária (no ângulo de 50°)
| Item | Variações |
| --- | --- |
| Focas | 5 aparências (Clássica, Bebê, Careca, Ninja, Princesa) |
| Animações de cada foca | parada, andando, focando (uma por objeto: lendo, digitando, escrevendo, exercitando, meditando, genérico), comemorando, deslizando de barriga, escorregando/caindo na água |
| Cenário | banquisa (gelo com bordas), água ao redor, enfeites |
| Objetos | livro, notebook, caderno, halteres, almofada, genérico |
| Interface | balão de fala, aviso "+N focando", ícone de peixinho da reação |

Formato e tamanhos exatos: ver decisão em aberto 3.

---

## 7. Tarefas de implementação
Em ordem. As marcadas com ⛔ dependem de uma decisão em aberto (seção 8).

| # | Tarefa | Depende de |
| --- | --- | --- |
| T1 | **Dados da cena:** serviço que busca os amigos focando (reaproveita `listarFocandoAgora`), junta o nível e a aparência, limita a 12 e calcula o "+N". Atualiza a cada 20 s com a tela aberta. | — |
| T2 | **Categoria da tarefa → animação e objeto:** função pura no domínio, a partir das mesmas regras de `emojiDaTarefa`, com testes. | — |
| T3 | **Layout da cena:** posições dos "cantinhos" na banquisa (centro para o usuário, até 12 ao redor), ordem de desenho pela profundidade, escala pela perspectiva. Funções puras, com testes. | — |
| T4 | **Componente da cena com arte provisória** (focas atuais, sem ângulo, só para validar o layout e o toque). | T1, T3, ⛔ decisão 1 |
| T5 | **Balão de fala:** toque numa foca abre o balão (@, nível, tarefa com emoji, tempo restante, "Ver perfil"); some sozinho. | T4 |
| T6 | **Ninguém focando:** só a foca do usuário e a fala do Foque. | T4 |
| T7 | **Animações de entrar e sair** (deslizar, comemorar, cair na água), comparando a lista nova com a anterior a cada busca. | T4 |
| T8 | **Arte final:** trocar a arte provisória pela do ângulo de 50°. | ⛔ decisão 3 (arte) |
| T9 | **Reações — banco:** migration com a tabela de reações, função de enviar (só entre amigos, uma por sessão do amigo) e leitura das recebidas. | — |
| T10 | **Reações — app:** tocar e segurar numa foca para mandar "Força! 🐟"; aviso discreto na tela de foco de quem recebe. | T4, T9, ⛔ decisão 4 |
| T11 | **Desempenho e bateria:** animação em ritmo baixo, pausar quando a tela apaga ou o app vai para o fundo, testar com 12 focas num celular simples. | T4 a T8 |
| T12 | **Documentação e testes** com as contas de teste (@teste e @blambaa focando ao mesmo tempo). | todas |

---

## 8. Decisões em aberto
1. **Onde fica a cena na tela da sessão:** no lugar do mascote atual, abaixo do temporizador ou em tela cheia com o temporizador por cima?
2. ~~3D de verdade ou falso 3D?~~ **Decidido: falso 3D (2,5D).**
3. **Arte:** você gera os modelos 3D e renderiza as animações no ângulo de 50° (como fez com as GIFs), ou eu proponho antes uma lista exata de quadros, tamanhos e formato para você produzir?
4. **Reações entre amigos:** entram na primeira versão ou numa segunda etapa?
5. **Não distrair** (sugestão 1, ainda não confirmada): a cena pode ser recolhida? Fica sempre sem som? Ocupa só parte da tela?

# Redesign: proposta e especificação (revisão 4)

Status: **aprovado pelo usuário em 24/12/2026**. Aplicar pelas sessões da seção 9.
Imagens: `telas-onde-erro.png`, `telas-celular.png` e `telas-desktop.png`; `ideia-extra.png` é o exercício opcional da R6. A pasta `telas/` tem cada tela em tamanho cheio. Ranges de exemplo, histórico inventado.
Para o Claude Code: `referencia.html` é o código que gerou as imagens. Serve para copiar cores, medidas e cálculos. O usuário não precisa abrir.
Base: branch `fase-3.3-progresso` (commit `a609c00`). A `main` ainda está na fase 2.2; as fases 3.1 a 3.3 não foram mescladas. A R1 parte da `fase-3.3-progresso`, não da `main`.

Em caso de conflito: `docs/decisoes.md` manda nas regras de poker, este arquivo manda no comportamento das telas, as imagens mandam na aparência.

## 1. A ideia

1. **Dois modos.** Estudo é para aprender: range aberto, correção na hora, sem pressão. Desafio é para medir: condições fixas, sem ajuda. **Só o desafio conta na evolução.**
2. **O app responde três perguntas.** Para que lado eu erro? A **Mira**. Onde no range? O **Mapa de erros**. O que corrijo primeiro? A lista de **leaks**, cada um com um botão que abre o estudo dele.
3. **Abrir e treinar em um toque.** Um spot, um botão grande, a última configuração pronta.
4. **A serra é o seu range.** Cada crista é uma linha da grade e a altura é o quanto o range joga ali. O mesmo desenho vira o ícone do spot.
5. **Treinar parece jogar.** Cartas perto do polegar, arrastáveis.

O ciclo: fazer o desafio, ver o leak, estudar o leak, desafiar de novo e ver se fechou.

## 2. O que o usuário decidiu

| Assunto | Decisão |
| --- | --- |
| Menu | Sempre visível |
| Range | **Nenhuma linha ou borda entre as mãos**, nem clara nem escura. Só a cor separa |
| Arrastar cartas, ícone por range | Aprovados |
| All-in | Vinho (`--allin`) |
| Modos | Estudo e desafio; só o desafio conta |
| Ver o range no estudo | Sai o botão do topo. O range é uma aba que desliza sobre a mesa desfocada |
| Botão principal | Só ▶ e "Iniciar" |
| Troca de modo | Chave pequena que desliza; sem o bloco branco |
| Resultado | Sem a sequência das 30 mãos: o mapa de erros já mostra |
| Nome do modo no alto do treino | Só texto, sem caixa (parecia botão) |
| Nome do segundo modo | **Desafio** (antes "Avaliação"). Muda o nome, as regras são as mesmas |
| Trocar de spot na Evolução | Deslizando, como no início. Sem fileira de botões |
| Pintar a linha | Conteúdo no alto; em vez de frase explicando, uma legenda, só quando houver erro |
| Leaks | Só com regra fixa e contas, **sem IA** |
| Posição da mão no range e linha da mão | Só no estudo |
| Ficha da cor de quem aumentou, trilha com acerto e erro no topo | Ficam |

## 3. Estudo × desafio

| | Estudo | Desafio |
| --- | --- | --- |
| Para quê | Aprender | Medir |
| Dificuldade | À escolha: Fácil, Borda larga, Borda, Só a troca | Fixa: borda, N = 2 |
| Mãos | À escolha | 30 |
| Sorteio | Como hoje | Metade fold, metade jogo; com call e raise, os dois se alternam |
| Range | Na aba, quando você puxa | Não existe |
| Depois de responder | Nota, frequências e linha da mão | Vai para a próxima, sem nota |
| Trilha no topo | Verde e coral | Cinza |
| Mesa e início | Mesa verde, paisagem ao entardecer | Mesa azul, paisagem à noite |
| Voltar | Sim | Não |
| Conta na evolução | Não | Sim |

- **Por que condições fixas:** hoje 90% no Fácil e 90% na Borda viram o mesmo número. Fixas, dá para comparar uma semana com a outra.
- O acerto do desafio será **menor** que o de uma sessão Fácil, porque só cai mão difícil. A tela diz "Mãos na borda".
- Encerrar antes do fim: as mãos jogadas contam na mira, no mapa e nos leaks (C8), mas a barra em "Acerto por desafio" só aparece com as 30.
- O modo Desafio absorve o modo prova (T7) e o ajuste "Correção" some.

## 4. Onde erro e o que melhorar

### Mira
Gráfico com dois eixos: tight/loose na horizontal, passive/aggressive na vertical. **O centro é o range.**
- Posição: `x = taxa loose − taxa tight`, `y = taxa aggressive − taxa passive`. As taxas são as da seção 6 de `decisoes.md`. O desenho trava em ±36 pontos.
- Tamanho da mancha: taxa total de erro. Evita um engano: quem erra muito para os dois lados fica no centro, mas com mancha grande.
- "Antes" e "agora": primeira e segunda metade dos desafios do período.
- Spot sem call (open do BTN, open do SB) só tem tight/loose: a mira vira uma linha. Na visão "Todos", esses spots ficam na linha do meio.
- Menos de 8 mãos em um dos lados: sem veredito, só "x de y".

### Mapa de erros
A grade do range colorida pelo erro. A cor diz o lado (azul tight, rosa loose, turquesa passive, amarelo aggressive); a força diz quanto.
- Cada mão soma os próprios erros e metade dos erros das vizinhas de família. Sem isso, 30 mãos espalhadas em 169 quadrados não formam desenho.
- Ao fundo, em tom neutro, a silhueta do range. Mão que você errou de fato fica com o nome em branco forte.
- Tocar numa mão mostra "errou x de y".

### Leaks: "O que corrigir primeiro"
**É determinístico.** Contar erros, dividir, ordenar e preencher uma frase pronta. As mesmas mãos dão sempre o mesmo resultado, sem internet e sem IA. Famílias: pares (altos, médios, baixos), Ax, Kx, broadways, Qx e Jx, conectores suited e baixas, separando suited de offsuit.
Um leak é família de mãos + lado + spot: "Você folda broadways offsuit demais, BB vs open do UTG".
- Entra na lista com 3 erros ou mais e taxa de 20% ou mais.
- Ordem: erros esperados a cada 100 mãos naquele spot (taxa × combos das mãos de borda da família). Assim, uma família que aparece muito passa na frente de uma rara.
- Mostra a taxa, "x de y", a tendência e a linha de mãos. Com menos de 8 mãos, avisa "Ainda são poucas mãos".
- "Estudar" abre 15 mãos só dessa família.
- **Corrigido**: nos desafios recentes, 5 mãos ou mais e taxa abaixo de 10%. Sai da lista e vai para "Corrigidos".
- Não usa EV: os ranges não trazem esse dado (D12). A ordem fala de frequência, não de dinheiro.

### Onde aparece
- **Evolução** (item novo do menu): uma página por spot, começando por "Todos os spots". "Todos" mostra mira e leaks; um spot mostra também os números de cada lado e o mapa.
  - **Troca de spot deslizando para o lado**, em qualquer ponto da página: no nome, no conteúdo ou em cima do mapa. O alto é a paisagem noturna do spot, e nome, serra e página andam juntos com o dedo. O nome do próximo spot já aparece cortado na direita, apagado: é o convite para deslizar.
  - Pontos embaixo do nome, como no início. No desktop, também setas e trackpad.
  - Rolagem nativa (`scroll-snap`), não gesto feito à mão. Dois cuidados: as páginas precisam de `overscroll-behavior: auto contain` e o mapa de `touch-action: pan-x pan-y`; sem isso, o arrasto para o lado morre no meio do caminho.
- **Resultado do desafio**: conclusão em uma frase, mapa e mira de hoje contra a média anterior. Tocar numa mão do mapa mostra o que você fez e o que o range faz. Botões: "Estudar os erros" e "Novo desafio". No desktop, tudo cabe em 1440x840 sem rolar.
- **Início**: a linha "Seu maior leak" abre o estudo dele em um toque. Sem leak, não aparece.

## 5. Regras das outras telas

### Navegação
- Quatro destinos: **Treinar, Evolução, Spots, Ajustes**. Embaixo no celular, no topo a partir de 860px. Somem durante o treino e no resultado.
- **Spots** mostra o que é certo; **Evolução** mostra como você está.
- Rotas antigas de progresso redirecionam para Evolução. O voltar do Android continua funcionando.
- Todo gesto tem um botão que faz o mesmo.

### Início
- Carrossel nativo (`scroll-snap`): "Todos os spots", um por spot, "N spots escolhidos". Abre no último usado (T8). "Escolher spots" abre a lista com marcação múltipla.
- Botão principal: ▶ "Iniciar". Com sessão aberta, "Continuar". Sem subtítulo.
- **Chave de modo**: pequena, desliza com o dedo ou com um toque. A cor é a da mesa (verde no estudo, azul no desafio) e a paisagem passa de entardecer para noite junto com o dedo.
- Dificuldade e Mãos ficam embaixo nos dois modos. No desafio aparecem só com contorno e a palavra "fixa", sem ação.
- Desktop: comando à esquerda, leak e semana à direita, paisagem livre no meio.
- O aviso de borda inexistente (C4) aparece acima do botão.
- Nome opcional na saudação, guardado só no aparelho.

### Treino
- Ordem fixa: barra, trilha, mesa, linha da mão, botões, anterior/próxima. Nada muda de lugar depois da resposta (T1).
- **Aba do range (só no estudo)**: fica presa na borda direita da mesa, entre o BTN e o SB. Abre com um toque, puxando a mesa para o lado ou com a tecla R. O range acompanha o dedo, a mesa sai de foco e as suas cartas continuam nítidas.
  - Guarda empurrando de volta, tocando na aba, tocando na mesa desfocada ou com Esc. **Guarda sozinha na próxima mão**: cada mão começa sem o range à vista. Isso substitui o "lembra a última escolha" da T2.
  - Dá para responder com ela aberta. Aberta, ela segura o avanço automático.
  - Puxar menos de um terço volta ao lugar. As cartas têm prioridade: arrastar as cartas responde, arrastar a mesa abre o range.
  - Em tela baixa (360x560) o range cobre também as cartas, e a linha de baixo diz "Sua mão: A7o".
- Barra de cima: fechar, spot e "Estudo, mão 12 de 25" ou "Desafio, mão 15 de 30". Nenhum outro botão.
- "Anterior" fica embaixo, ao lado de Próxima.
- Arrastar: limite de 64px; soltar antes cancela. Direção sem ação não responde. **All-in não tem gesto**, só botão. O tempo conta até soltar.
- Teclado: ← fold, → call, ↑ raise, espaço para a próxima.
- Linha da mão: mesma carta alta e tipo, até 7 vizinhas de kicker. Em pares, os pares vizinhos.
- A mão atual só ganha destaque no range depois de responder (T2).

### Spots
- Lista com ícone, nome, quanto do baralho joga, desafios e acerto. O ícone é gerado do range, com a posição escrita; spot novo ganha o seu sem trabalho extra. Acima de 6 spots, a lista agrupa por tipo.
- Spot: lentes Range e Borda, e o range em texto. Mantém fonte e versão do range, "antes de simplificar" quando difere, e mãos de outra versão (C7). As imagens omitem estes três itens; não os remova.

### Ajustes
- Avançar sozinho, arrastar, vibrar, nome, exportar e importar.

## 6. Aparência

- Cores, raios e fonte: bloco `TOKENS` no começo do CSS de `referencia.html`. Substitui T9.
- **Damasco** só no botão principal, no item atual do menu e na lente Borda. **Cinza-azulado, verde, vermelho e vinho** só para fold, call, raise e all-in.
- Fonte Archivo variável, licença OFL, pacote `@fontsource-variable/archivo` (`wdth.css`, 90 KB em latin).
- Seleção em listas e chaves: fundo cinza-azulado, nunca branco.
- Grade com largura múltipla de 13 px, senão sobram frestas entre as células que parecem linhas.
- Serra em `<canvas>`, redesenhada só ao deslizar ou mudar de tamanho. Sem animação com "reduzir movimento".

## 7. O que muda no código

| Camada | Mudança |
| --- | --- |
| `src/domain` | Modo da sessão, sorteio do desafio, família de mãos, leaks, mapa suavizado, posição na mira, linha da mão, perfil da serra |
| `src/storage` | **Muda o formato**: a sessão ganha `modo` (`estudo` ou `desafio`). `schemaVersion` 3, com migração. Preferências: `gestos`, `vibrar`, `nome` |
| `src/ui` | Telas reescritas. Uma dependência nova, só da fonte |

**Migração:** sessões antigas entram como desafio, para a Evolução não nascer vazia. Elas foram feitas em outras condições, mas saem da conta sozinhas quando os ranges de exemplo forem trocados (C7).

**All-in:** só o token de cor entra agora. A ação `allin` entra em `ACOES` junto com o primeiro spot que a usar, como a mais agressiva (C1).

O `referencia.html` é JavaScript simples. **Não copie a estrutura dele**: use os componentes Preact e o domínio que já existem. A barra "Celular / Desktop" e a moldura não fazem parte do app.

## 8. Decisões que mudam em `decisoes.md`

- **D5 e T7**: modo prova vira Desafio.
- **T3**: mãos com o range aberto **deixam de contar** no progresso. Inverte uma decisão do usuário, por consequência dos dois modos.
- **T2, T4, T6, T8, T9** e a seção 6 (progresso, mapa, "Treinar estas mãos").

A sessão R1 atualiza esse arquivo **antes** do código.

## 9. Sessões do Claude Code

A pasta inteira vai para `docs/planos/redesign/` no projeto. Uma branch e um pull request por sessão, cada uma a partir da anterior. **Nada entra na `main` sem o ok do usuário**, porque a `main` publica o app.

**R1: regras, sem mudar tela**

```
Leia CLAUDE.md, docs/decisoes.md e docs/planos/redesign/redesign.md. O redesign foi aprovado.
Primeiro atualize docs/decisoes.md com o que a seção 8 lista e acrescente as sessões R1 a R5
em docs/fases.md, apontando para o redesign.md sem repetir regras.
Depois implemente as linhas src/domain e src/storage da seção 7, com testes antes do código e
nomes em linguagem de poker. Nenhuma tela muda de aparência nesta sessão.
```

Pronto quando os testes dizem: sessão de estudo não entra na evolução; backup antigo importa sem perder mãos; o desafio de 30 mãos tem 15 de fold; 2 erros não viram leak e 3 em 10 viram; a linha da A7o vai de ATo a A4o.

**R2: base visual, navegação, início e ajustes**

```
Leia docs/planos/redesign/redesign.md e veja docs/planos/redesign/telas/.
Implemente os tokens, a fonte, a navegação, o Início com a serra e a chave de modo que leva a
paisagem do entardecer à noite, e os Ajustes. Valores exatos em referencia.html. As outras telas só herdam as cores novas.
Tire screenshots do app e de referencia.html em 360x560, 390x800 e 1440x840, compare lado a
lado e corrija as diferenças antes de terminar.
```

Pronto quando: abrir e começar a treinar leva um toque, e a serra muda ao deslizar.

**R3: treino nos dois modos**

```
Leia docs/planos/redesign/redesign.md, seções 3 e 5 (Treino), e veja docs/planos/redesign/telas/.
Implemente a mesa nova, a linha da mão, a aba do range, arrastar as cartas, teclado e o
desafio. Atualize os testes de tela. Teste o gesto com toque: nas cartas, arrasto curto
cancela e longo responde; na mesa, puxar abre o range e nunca responde a mão. Compare screenshots nos mesmos três tamanhos.
```

Pronto quando: um estudo e um desafio inteiros no seu celular, só arrastando, sem resposta sem querer e sem o Android voltar de tela ao puxar o range.

**R4: evolução e resultado**

```
Leia docs/planos/redesign/redesign.md, seção 4, e veja telas-onde-erro.png.
Implemente Evolução (páginas que deslizam, mira, mapa de erros, leaks), o resultado do desafio e o fim do estudo.
Os cálculos já estão em src/domain desde a R1. Teste o deslizar com toque real
do Playwright: na página, no nome e sobre o mapa; rolar para baixo não pode trocar de spot. Compare screenshots nos mesmos três tamanhos.
```

Pronto quando: do resultado de um desafio, um toque leva ao estudo dos erros.

**R5: spots e limpeza**

```
Leia docs/planos/redesign/redesign.md, seção 5 (Spots). Refaça a lista e a tela do spot com as
lentes Range e Borda, redirecione as rotas antigas e apague o código que ficou sem uso.
Compare screenshots nos mesmos três tamanhos.
```

Pronto quando: o progresso que já estava no celular continua lá.

**R6, opcional: pintar a linha** (`ideia-extra.png`). Um exercício do **estudo**, não do desafio. O app mostra uma família inteira ("Ax offsuit"), você pinta cada mão com a ação que faria e toca em Conferir. O conteúdo começa no alto da tela. As erradas ganham contorno coral e a ação certa embaixo do nome. **Só se houver erro**, entre as mãos e os botões aparece a legenda: um quadrado de exemplo com contorno coral, "AXo" e "Ação" em destaque, e ao lado "Mão que você errou". Não entra nas sessões R1 a R5; o usuário decide depois de usar o resto.

## 10. Riscos

- **Pouca amostra.** Um desafio tem 30 mãos; os leaks começam a dizer algo depois de umas 3 ou 4 no mesmo spot. Os limites (3 erros, 20%, 8 mãos) são palpites meus para calibrar com uso.
- **Range de exemplo.** O app vai apontar leaks contra ranges escritos pelo Claude. Troque-os antes de levar a lista a sério.
- **Puxar o range no Android.** Arrastar a partir da borda da tela é o gesto de voltar do sistema. Por isso a aba abre com toque e o arrasto vale na mesa toda, não só na borda. Conferir no aparelho na R3.
- **Desfoque em celular antigo.** Se a animação engasgar, trocar o desfoque por escurecer a mesa.
- **Gesto sem querer.** Os 64px também são palpite. A chave em Ajustes desliga.
- **Aparelho real.** As imagens e os gestos foram testados só em Chrome de computador, com toque simulado. Falta um Android de verdade.

Fica para depois: comparar dois ranges na mesma grade, som, tema claro.

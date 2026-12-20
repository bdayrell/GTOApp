# Plano v2: decisões do app de treino pré-flop

Dec 19, 2026 · @Bruno

Este documento substitui o plano anterior e é a fonte única das decisões: cada uma aparece uma vez. O mesmo texto está no kit para o Claude Code em `docs/decisoes.md`, junto com `CLAUDE.md`, as sessões por fase e o guia do formato de ranges.

## 1. Produto e escopo

| # | Decisão | Status |
| --- | --- | --- |
| D1 | App estático, pessoal, sem login e sem banco. GitHub Pages, repositório público. | Fechada |
| D2 | Foco: cash 6-max, 100bb, pré-flop. 9-max, MTT, banco de dados e sincronização na fase 4. ICM e pós-flop fora de escopo por enquanto. | Fechada |
| D3 | Mobile first, Android (Chrome). Responsivo no PC. | Fechada |
| D4 | Sem PWA. No Android o Chrome não apaga o armazenamento por inatividade (a regra de 7 dias é do Safari). O app pede armazenamento persistente (`navigator.storage.persist()`) e oferece exportar/importar o progresso. O atalho na tela inicial funciona pelo menu do Chrome. | Fechada |
| D5 | Feedback logo após cada mão. “Modo prova” na fase 3. | Padrão adotado (sem resposta) |
| D6 | A referência do relatório é o próprio range do spot. Range de referência separado na fase 3, se fizer falta. | Padrão adotado (sem resposta) |

## 2. Ranges e spots

| # | Decisão | Status |
| --- | --- | --- |
| D7 | Ranges de fontes gratuitas, personalizados por você, todos em `data/spots/` no repositório público. Não existe “range privado”. | Fechada |
| D8 | Spots do MVP: BB vs open do UTG (2.5x, 3bet para 11bb), open do BTN (2.5x), open do SB (3x, raise ou fold). Todos 100bb. | Fechada |
| D9 | Os ranges iniciais são de exemplo, escritos pelo Claude só para validar o app, e dizem isso no campo `source`. Você troca por ranges de fonte confiável antes de treinar de verdade. | Fechada |
| D10 | Formato YAML, um range por ação em notação padrão, frequência opcional (`A5s:0.5`). | Fechada |

## 3. Simplificação de frequências

O YAML guarda o range como veio da fonte. Ao carregar, o app simplifica, e treina e mostra o resultado simplificado. Não há script separado: mudar o limiar em `data/config.yaml` muda o treino. Cada spot pode ter limiar próprio.

1. Toda ação abaixo de `minFreq` (padrão 15%) vai a 0, e o que ela tinha soma na ação dominante.
2. Se a ação dominante ficou com `maxFreq` ou mais (padrão 85%), ela vira 100%.

Exemplo: 4/16/80 (3bet/call/fold) vira 0/16/84. Fold é a melhor ação, call é aceita, 3bet é erro.

Os 15% e 85% são uma convenção prática, não um número teórico: abaixo de \~15% a diferença de EV entre as ações de uma mistura costuma ser pequena e ninguém reproduz essa frequência na mesa.

## 4. Pontuação

| # | Decisão | Status |
| --- | --- | --- |
| D11 | Modo leniente, sem RNG. Sobre o range simplificado: melhor (✓✓) = ação de maior frequência; aceita (✓) = outra ação com frequência > 0; erro (✗) = ação com 0. Melhor e aceita valem 1 ponto, erro vale 0. | Fechada |
| D12 | Gravidade do erro pelo nível de borda da mão: nível 1 ou 2 = erro de borda; nível 3 ou mais = erro grave (falha de memória do range). Não usamos EV porque os ranges não trazem EV. | Fechada |
| D13 | Tempo: acerto acima de 5 s (valor em data/config.yaml, slowDecisionSeconds) conta como acerto lento (certo, mas ainda não automatizado). Não muda a pontuação. Sem modo cronometrado; acertos lentos alimentam o modo “meus erros” na fase 3. | Fechada |

## 5. Borda e modos de sorteio

Modo fácil: sorteia qualquer combo do baralho (par pesa 6, suited 4, offsuit 12), sem filtro de folds triviais. Modo difícil: sorteia, com peso igual, as células com nível de borda ≤ N (1 a 3, padrão 2).

1. Perfil de uma célula = (ação dominante, é mista?). Mista = mais de uma ação com frequência > 0 depois da simplificação.
2. Duas células vizinhas (8 direções) têm uma mudança entre elas se os perfis são diferentes.
3. Nível 1 = toda célula com pelo menos uma mudança com algum vizinho, ou seja, os dois lados da troca.
4. Nível k = células a k−1 passos da célula de nível 1 mais próxima.

Com a sua correção: A5s call e A6s fold são ambas nível 1, então N=2 sorteia de A4s a A7s (mais os vizinhos diagonais na mesma faixa). Uma célula mista cercada de células puras tem ela e os 8 vizinhos no nível 1. A fronteira entre call e 3bet conta como borda. Limitação aceita: na grade, AKs é vizinho de KK e A5s não é vizinho de A5o.

## 6. Relatório

Para quem está decorando ranges, o relatório tem que dizer quais mãos estudar e para que lado você erra. Estatística de mistura vem depois, quando houver amostra.

Fim de sessão (MVP):

1. Placar: % de acertos, erros graves em destaque, tempo médio.
2. Direção do erro por spot, contando só os erros: apertado (foldou onde o range joga), solto (jogou onde o range folda), passivo (pagou onde o range só aumenta), agressivo (aumentou onde o range só paga). Exemplo: “BB vs UTG: 7 de 9 erros foram apertados”.
3. Mãos para estudar: erros (graves primeiro) e acertos lentos, cada um com a grade destacando a célula.

Tela de progresso (MVP): placar por spot ao longo das sessões e mapa de calor de erros sobre a grade 13x13.

Fase 3: relatório de mistura (só com 20+ decisões em mãos mistas) e erros por família de mão.

O que mudou e por quê: comparar o seu fold % com o do range precisa de muitas mãos para não ser ruído e depende do modo de sorteio. Contar a direção dos erros responde “estou foldando demais no BB?” de forma confiável desde a primeira sessão. A matriz de confusão saiu porque a direção do erro diz o mesmo em linguagem de poker.

## 7. Dados e publicação

“Embutir no build” quer dizer: no `npm run build`, o Vite lê os YAML, converte e coloca os ranges dentro do JavaScript gerado. O site publicado não lê arquivos soltos.

Fluxo de edição: editar YAML, fazer push, o GitHub Actions roda testes e build. Se passar, publica em 1 a 2 minutos. Se falhar (ex.: `bb-vs-utg: A5s soma 1.20, máximo 1`), o site continua na versão anterior e o Actions mostra o erro. É isso que “o validador recusa o arquivo” significa.

## 8. Camada de domínio

O que o plano anterior chamava de “motor” é a camada de domínio (`src/domain/`): TypeScript puro com as regras do problema (notação, grade, simplificação, borda, sorteio, pontuação, relatório). Não conhece tela nem armazenamento, por isso é testável sem navegador.

## 9. Fases

| Fase | Entrega | Sessões |
| --- | --- | --- |
| 0 | Projeto, deploy e visualizador de range: um YAML real aparece como grade no celular, e um YAML inválido bloqueia o deploy | 2 |
| 1 | Camada de domínio completa: simplificação, borda (visível no visualizador), sorteio, pontuação, relatório | 2 |
| 2 | MVP jogável: configuração, treino, feedback, relatório, progresso com mapa de calor, exportar/importar | 2 |
| 3 | Memorização: modo “meus erros”, modo prova, relatório de mistura, mais spots | a definir |
| 4 | Editor visual de range, banco de dados, 9-max e MTT | a definir |

O pedido de cada sessão e o critério de pronto estão em `docs/fases.md` do kit.

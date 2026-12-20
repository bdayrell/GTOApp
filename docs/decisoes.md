# Decisões do projeto

Fonte única das decisões. Cada decisão aparece uma vez, aqui. Os outros documentos apontam para cá.
Atualizado em 19/12/2026. Plano v2 aceito pelo usuário.

## 1. Produto e escopo

| # | Decisão | Status |
| --- | --- | --- |
| D1 | App estático, pessoal, sem login e sem banco. Hospedado no GitHub Pages, repositório público. | Fechada |
| D2 | Foco: cash 6-max, 100bb, pré-flop. 9-max, MTT, banco de dados e sincronização ficam para a fase 4. ICM e pós-flop fora de escopo por enquanto. | Fechada |
| D3 | Mobile first, Android (Chrome). Responsivo no PC. | Fechada |
| D4 | Sem PWA. No Android o Chrome não apaga o armazenamento por inatividade (a regra de 7 dias é do Safari/iPhone). O app pede armazenamento persistente com uma linha (`navigator.storage.persist()`) e oferece exportar/importar o progresso. Atalho na tela inicial funciona pelo menu do Chrome sem PWA. | Fechada |
| D5 | Feedback logo após cada mão. "Modo prova" (feedback só no fim) na fase 3. | Padrão adotado (sem resposta) |
| D6 | A referência do relatório é o próprio range do spot. Range de referência separado fica para a fase 3, se fizer falta. | Padrão adotado (sem resposta) |

## 2. Ranges e spots

| # | Decisão | Status |
| --- | --- | --- |
| D7 | Ranges de fontes gratuitas, personalizados pelo usuário, todos no repositório público em `data/spots/`. Não existe "range privado". | Fechada |
| D8 | Spots do MVP: BB vs open do UTG (2.5x, 3bet para 11bb), open do BTN (2.5x), open do SB (3x, estratégia raise-or-fold). Todos 100bb. | Fechada |
| D9 | Os ranges iniciais são **de exemplo**, escritos pelo Claude só para validar o app. O usuário substitui por ranges de fonte que ele confia antes de treinar de verdade. Cada arquivo diz isso em `source`. | Fechada |
| D10 | Formato: YAML, um range por ação em notação padrão, frequência opcional (`A5s:0.5`). Detalhes em `formato-de-ranges.md`. | Fechada |

## 3. Simplificação de frequências

O YAML guarda o range como veio da fonte. Ao carregar, a camada de domínio aplica `simplify` e o app treina e mostra o resultado simplificado. Não há script separado: mudar o limiar em `data/config.yaml` muda o treino.

Regra, por célula:

1. Toda ação com frequência abaixo de `minFreq` (padrão 0.15) vai a 0, e o que ela tinha soma na ação dominante.
2. Se a ação dominante ficou com `maxFreq` ou mais (padrão 0.85), ela vira 1 e as outras 0.

Exemplo: 4/16/80 (3bet/call/fold) vira 0/16/84 no passo 1 e fica assim (84 < 85). Fold é a melhor ação, call é aceita, 3bet é erro.

Por que 15% e 85%: é uma convenção prática, não um número teórico. Abaixo de ~15% a diferença de EV entre as ações de uma mistura de solver costuma ser pequena e ninguém reproduz essa frequência na mesa. Ajuste em `config.yaml` se quiser treinar mais ou menos mistas. Limiar por spot: campo opcional `simplify` no YAML do spot sobrescreve o global.

## 4. Pontuação

| # | Decisão | Status |
| --- | --- | --- |
| D11 | Modo leniente, sem RNG. Por decisão, sobre o range simplificado: **melhor** (✓✓) = a ação de maior frequência; **aceita** (✓) = outra ação com frequência > 0; **erro** (✗) = ação com frequência 0. Melhor e aceita valem 1 ponto; erro vale 0. | Fechada |
| D12 | Gravidade do erro pelo nível de borda da mão (seção 5): nível 1 ou 2 = **erro de borda**; nível 3 ou mais = **erro grave** (falha de memória do range, não de detalhe). Não usamos EV porque os ranges não trazem EV. | Fechada |
| D13 | Tempo: cada decisão grava o tempo. Acerto acima de `slowDecisionSeconds` (padrão 5 s) conta como **acerto lento**: certo, mas ainda não automatizado. Não muda a pontuação. Não haverá modo cronometrado; acertos lentos alimentam o modo "meus erros" na fase 3. | Fechada |

## 5. Borda e modos de sorteio

**Modo fácil**: sorteia qualquer combo do baralho (classe pesa pelos combos: par 6, suited 4, offsuit 12). Sem filtro de folds triviais.

**Modo difícil**: sorteia, com peso igual, as células com nível de borda ≤ N. N de 1 a 3, padrão 2.

Algoritmo, sobre a grade 13x13 do range simplificado:

1. **Perfil** de uma célula = (ação dominante, é mista?). Mista = mais de uma ação com frequência > 0.
2. Duas células vizinhas (8 direções, incluindo diagonais) têm uma **mudança** entre elas se os perfis são diferentes.
3. **Nível 1** = toda célula que tem pelo menos uma mudança com algum vizinho. Ou seja, os dois lados da troca.
4. **Nível k** = células a k−1 passos (8 direções) da célula de nível 1 mais próxima.

Resultados que o teste precisa provar:

- A5s call 100% e A6s fold 100%: A5s e A6s são nível 1. N=2 sorteia de A4s a A7s (mais vizinhos diagonais na mesma faixa). Era a sua correção ao plano anterior.
- Célula mista cercada de células puras: ela e os seus 8 vizinhos são nível 1.
- Range 100% fold não tem borda; o modo difícil avisa e não começa.
- A fronteira entre call e 3bet conta como borda.

Limitação aceita: na grade, AKs é vizinho de KK e A5s não é vizinho de A5o. Simplicidade vence precisão aqui.

## 6. Relatório

Princípio: para quem está decorando ranges, o relatório tem que dizer **quais mãos estudar** e **para que lado erra**. Estatística fina de mistura vem depois, quando houver amostra.

Relatório de fim de sessão (MVP), nesta ordem:

1. **Placar**: % de acertos, número de erros graves em destaque, tempo médio.
2. **Direção do erro por spot**, em frase, contando só os erros:
   - *Apertado*: foldou onde o range joga.
   - *Solto*: jogou onde o range folda.
   - *Passivo*: pagou onde o range só aumenta.
   - *Agressivo*: aumentou onde o range só paga.
   Exemplo: "BB vs UTG: 7 de 9 erros foram apertados (fold com mão de call)". Responde "estou foldando demais no BB?" sem estatística que engana com 20 mãos.
3. **Mãos para estudar**: lista dos erros (graves primeiro) e dos acertos lentos, cada um com a grade do spot destacando a célula.

Tela de progresso (MVP):

- Placar por spot ao longo das sessões.
- **Mapa de calor de erros** sobre a grade 13x13, por spot.

Fase 3:

- **Mistura**: nas células mistas, a parcela de cada ação que você escolheu vs a esperada, por spot, só com 20+ decisões em mãos mistas. Responde "estou mixando certo?".
- Erros por família de mão (pares, Ax suited, broadways offsuit, suited connectors).

Por que mudou em relação ao plano anterior: a comparação de frequência agregada (seu fold % vs o do range) precisa de muitas mãos para não ser ruído, e é sensível ao modo de sorteio. Contar a direção dos erros dá a mesma resposta prática e é confiável desde a primeira sessão. A matriz de confusão saiu porque a direção do erro diz a mesma coisa em linguagem de poker.

## 7. Dados e publicação

- "Embutir no build": no `npm run build`, o Vite lê os YAML de `data/spots/`, converte para objetos e coloca dentro do JavaScript gerado em `dist/`. O site publicado não lê arquivos soltos; os ranges já estão dentro dele.
- Fluxo de edição: editar YAML → commit e push → o GitHub Actions roda os testes e o build → se passar, publica em 1 a 2 minutos; se falhar, o site continua na versão anterior e o Actions mostra o erro (ex.: `bb-vs-utg: A5s soma 1.20, máximo 1`).
- Local: `npm run dev` mostra o mesmo erro na tela do navegador.

## 8. Camada de domínio

O que o plano anterior chamava de "motor" é a **camada de domínio** (`src/domain/`): código TypeScript puro com as regras do problema (notação, grade, simplificação, borda, sorteio, pontuação, relatório). Não conhece tela nem armazenamento, por isso é testável sem navegador.

## 9. Detalhes definidos na construção

Pontos que as seções acima deixavam em aberto. Padrão adotado pelo Claude Code; mude aqui se discordar.

| # | Decisão |
| --- | --- |
| C1 | **Empate** (ex.: 3bet 50% / call 50%): a ação mais agressiva é a dominante para o perfil da célula e para a direção do erro. Na pontuação, as duas são **melhor** (✓✓), porque as duas têm a maior frequência. |
| C2 | **Notação estrita**: `AJ+` é recusado por ser ambíguo (escreva `AJs+` ou `AJo+`), e intervalos que mudam a carta alta (`T9s-76s`) também. |
| C3 | **Direção do erro em mão mista**: vale a ação dominante. Se o range folda 70% e paga 30% e você deu 3bet, o erro é *solto* (a mão é principalmente fold). |
| C4 | **Modo difícil com vários spots**: o spot é sorteado primeiro, com peso igual, e depois a mão dentro dele. Se um dos spots escolhidos não tem borda, o app diz qual e não começa. |
| C5 | **Mãos para estudar**: uma linha por mão e spot, com quantas vezes você errou. Mão com erro e acerto lento aparece uma vez só, como erro. |
| C6 | **Importar progresso junta, não substitui**: sessões do arquivo entram ao lado das que já existem; importar o mesmo arquivo duas vezes não duplica nada. |
| C7 | **Mudou a `version` do range**: o progresso mostra só decisões da versão atual. As antigas continuam guardadas e o app diz quantas são. |
| C8 | **Cada mão é salva na hora**: fechar o app no meio da sessão não perde as mãos já jogadas. |

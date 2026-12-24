# Decisões do projeto

Fonte única das decisões. Cada decisão aparece uma vez, aqui. Os outros documentos apontam para cá.
Atualizado em 22/12/2026: feedback da primeira semana de uso (fase 3) aceito pelo usuário. Plano v2 aceito em 19/12/2026.

## 1. Produto e escopo

| # | Decisão | Status |
| --- | --- | --- |
| D1 | App estático, pessoal, sem login e sem banco. Hospedado no GitHub Pages, repositório público. | Fechada |
| D2 | Foco: cash 6-max, 100bb, pré-flop. 9-max, MTT, banco de dados e sincronização ficam para a fase 4. ICM e pós-flop fora de escopo por enquanto. | Fechada |
| D3 | Mobile first, Android (Chrome). Responsivo no PC. | Fechada |
| D4 | Sem PWA. No Android o Chrome não apaga o armazenamento por inatividade (a regra de 7 dias é do Safari/iPhone). O app pede armazenamento persistente com uma linha (`navigator.storage.persist()`) e oferece exportar/importar o progresso. Atalho na tela inicial funciona pelo menu do Chrome sem PWA. | Fechada |
| D5 | Duas formas de correção: **a cada mão** (padrão) ou **no fim**, o **modo prova**. No modo prova não há nota por mão nem painel do range; tudo aparece no relatório. Detalhes na seção 10. | Fechada (22/12) |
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
| D12 | Gravidade do erro pelo nível de borda da mão (seção 5): nível 1 = **erro marginal**; nível 2 ou mais, ou mão sem borda = **erro grosseiro** (falha de memória do range, não de detalhe). Não usamos EV porque os ranges não trazem EV. Até 22/12 o limite era nível 2 e o nome era "erro de borda": quase todo erro caía ali. Decisões salvas antes disso guardam a gravidade antiga. | Fechada (22/12) |
| D13 | Tempo: cada decisão grava o tempo. Acerto acima de `slowDecisionSeconds` (padrão 5 s) conta como **acerto lento**: certo, mas ainda não automatizado. Não muda a pontuação. Não haverá modo cronometrado; acertos lentos entram em "Treinar estas mãos" (seção 6). Na tela, o acerto lento mostra só um ⏱ com o tempo. | Fechada |

## 5. Borda e modos de sorteio

**Modo fácil**: sorteia qualquer combo do baralho (classe pesa pelos combos: par 6, suited 4, offsuit 12). Sem filtro de folds triviais.

**Modo difícil**: sorteia, com peso igual, as células com nível de borda ≤ N. N de 1 a 3, padrão 2.

Algoritmo, sobre o range simplificado:

1. **Perfil** de uma mão = (ação dominante, é mista?). Mista = mais de uma ação com frequência > 0.
2. **Vizinhas de família**: duas mãos são vizinhas só se estão na mesma linha da notação de range, a um degrau de distância:
   - **mesma carta alta, kicker vizinho**: T8s e T7s, K9o e K8o (como em `T8s+`, `K9o+`);
   - **mesmo espaço entre as cartas, um degrau acima ou abaixo**: T9s e 98s, J9s e T8s (a diagonal dos connectors e dos gappers: T9s, 98s, 87s...);
   - **pares**: 99 e 88 (como em `22+`).
   Suited só é vizinha de suited, offsuit de offsuit e par de par.
3. Duas vizinhas têm uma **mudança** entre elas se os perfis são diferentes.
4. **Nível 1** = toda mão que tem pelo menos uma mudança com alguma vizinha. Ou seja, os dois lados da troca.
5. **Nível k** = mãos a k−1 passos (só entre vizinhas de família) da mão de nível 1 mais próxima. Mão que não chega a nenhuma borda fica sem nível (ex.: no open do SB com 22+, nenhum par tem borda).

Resultados que o teste precisa provar:

- A5s call 100% e A6s fold 100%: A5s e A6s são nível 1. N=2 sorteia de A4s a A7s.
- T8s open e T7s fold: T6s é nível 2, mesmo encostada no 97s na grade.
- JTo open, T9o fold: T9o é nível 1 e T8o é nível 2, mesmo encostada no 99 na grade.
- T9s open: 98s é nível 1.
- K8s e Q8s não são vizinhas (mesmo kicker, carta alta diferente). T8s e T8o não são vizinhas.
- Célula mista cercada de células puras: ela e as suas vizinhas de família são nível 1.
- Range 100% fold não tem borda; o modo difícil avisa e não começa.
- A fronteira entre call e 3bet conta como borda.

Por que mudou (22/12): com 8 direções na grade, T6s virava vizinha do 97s e T8o do 99, ligações que não têm nada a ver com poker, e cerca de 130 das 169 mãos ficavam a 2 passos da borda. A vizinhança por família segue a notação que o usuário usa para decorar o range. Ele quer testar na prática se K8s e Q8s deveriam ser vizinhas.

Alternativa recusada: classificar a borda por IA. Dentro do app pediria servidor e chave paga (contra D1), e a resposta mudaria de um dia para o outro, sem teste possível.

## 6. Relatório

Princípio: para quem está decorando ranges, o relatório tem que dizer **quais mãos estudar** e **para que lado erra**. Estatística fina de mistura vem depois, quando houver amostra.

Relatório de fim de sessão (MVP), nesta ordem:

1. **Placar**: % de acertos, número de erros grosseiros em destaque, tempo médio.
2. **Direção do erro por spot**, contando só os erros. Termos em inglês (22/12), como o usuário fala:
   - *Tight*: foldou onde o range joga.
   - *Loose*: jogou onde o range folda.
   - *Passive*: pagou onde o range só aumenta.
   - *Aggressive*: aumentou onde o range só paga.
   Mostrado de dois jeitos:
   - Em frase: "BB vs UTG: 7 de 9 erros foram tight (fold com mão de call)".
   - Em **porcentagem dentro de cada lado** (seção "Tendência" abaixo).
3. **Mãos para estudar**: lista dos erros (grosseiros primeiro) e dos acertos lentos, cada um com a grade do spot destacando a célula.

**Tendência** (22/12), no relatório e no progresso, por spot:

- *Tight* = erros tight ÷ mãos em que a ação dominante do range não é fold.
- *Loose* = erros loose ÷ mãos em que a ação dominante é fold.
- *Passive* e *aggressive*, só em spots com call e raise: erros passive ÷ mãos de raise; erros aggressive ÷ mãos de call.
- Cada taxa mostra também "x de y". O lado com a taxa maior dá a frase "Você está tight" (ou loose). Taxas iguais: "equilibrado".
- Por que taxa e não contagem: no modo fácil a maioria das mãos é fold, e contar erros faria qualquer um parecer loose.

Tela de progresso:

- **Período**: 7 dias, 30 dias ou tudo (padrão 30 dias). Vale para tudo na tela do spot.
- Placar por spot ao longo das sessões e a tendência.
- **Mapa de erros por direção** sobre a grade 13x13: a cor diz para que lado você errou naquela mão (a direção mais comum), e o tom mais forte quer dizer 2 erros ou mais. Substitui o mapa de calor.
- **Treinar estas mãos**: até 12 mãos do período, as com mais erros primeiro, depois acertos lentos. O botão começa uma sessão só com elas (adianta o modo "meus erros").

Depois:

- **Mistura**: nas células mistas, a parcela de cada ação que você escolheu vs a esperada, por spot, só com 20+ decisões em mãos mistas. Responde "estou mixando certo?".
- Erros por família de mão (pares, Ax suited, broadways offsuit, suited connectors).
- Repetição espaçada de verdade (peso por data do erro) no lugar de "Treinar estas mãos".

Por que mudou em relação ao plano anterior: a comparação de frequência agregada (seu fold % vs o do range) precisa de muitas mãos para não ser ruído, e é sensível ao modo de sorteio. Contar a direção dos erros, e dividir cada lado pelas mãos daquele lado (tendência), dá a mesma resposta prática e não depende do modo de sorteio. A matriz de confusão saiu porque a direção do erro diz a mesma coisa em linguagem de poker.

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
| C3 | **Direção do erro em mão mista**: vale a ação dominante. Se o range folda 70% e paga 30% e você deu 3bet, o erro é *loose* (a mão é principalmente fold). |
| C4 | **Modo difícil com vários spots**: o spot é sorteado primeiro, com peso igual, e depois a mão dentro dele. Se um dos spots escolhidos não tem borda, o app diz qual e não começa. |
| C5 | **Mãos para estudar**: uma linha por mão e spot, com quantas vezes você errou. Mão com erro e acerto lento aparece uma vez só, como erro. |
| C6 | **Importar progresso junta, não substitui**: sessões do arquivo entram ao lado das que já existem; importar o mesmo arquivo duas vezes não duplica nada. |
| C7 | **Mudou a `version` do range**: o progresso mostra só decisões da versão atual. As antigas continuam guardadas e o app diz quantas são. |
| C8 | **Cada mão é salva na hora**: fechar o app no meio da sessão não perde as mãos já jogadas. |
| C9 | **Gravidade em decisões antigas**: decisões salvas antes de 22/12 guardam a gravidade da regra antiga (nível 1 ou 2 = borda). Não recalculamos: eram 3 dias de uso com ranges de exemplo. |

## 10. Tela de treino (22/12)

| # | Decisão |
| --- | --- |
| T1 | **Layout fixo**: a tela não troca mais da mesa para o range. Mesa, cartas e botões ficam no mesmo lugar antes e depois de responder. |
| T2 | **Painel do range**: abre e fecha por um botão na barra de cima, e lembra a última escolha. Com o painel aberto, a mesa fica compacta. A mão atual só ganha destaque na grade depois de responder. Não existe no modo prova. |
| T3 | **Mãos jogadas com o range aberto contam no progresso** como qualquer outra. Decisão do usuário, sabendo que ver o range enquanto decide é ler a resposta, não lembrar dela. |
| T4 | **Nota nos botões**: depois de responder, cada botão mostra a própria nota (✓✓, ✓ ou ✗) e o tocado ganha um contorno. A linha de resposta diz só a nota ("✗ Erro grosseiro"), sem frase explicando. Acerto lento acrescenta "⏱ 6,2 s". |
| T5 | **Avançar sozinho** (ligado por padrão, chave na tela inicial): acerto passa para a próxima em 1 s. Erro mostra uma barra de 3 s com **Pausar**; sem toque, segue. Pausado, aparece **Próxima**. Com a chave desligada, sempre aparece **Próxima**. |
| T6 | **Voltar**: revê as mãos anteriores da sessão (cartas, notas e range), só para ler. Não dá para responder de novo. Revendo, o avanço automático para. |
| T7 | **Modo prova**: sem nota, sem painel do range e sem voltar. Tocou numa ação, vem a próxima mão. O relatório do fim mostra tudo. |
| T8 | **Última configuração**: a tela inicial volta com os spots, o modo, o N, o número de mãos, a correção e o avanço automático da última vez. |
| T9 | **Cores**: fundo grafite, verde de feltro só na mesa, botão principal e destaques em branco. Ações: raise vermelho, call verde, fold azul-acinzentado. Nota: ✓✓ verde, ✓ verde-água, ✗ coral. Âmbar só para tempo. |

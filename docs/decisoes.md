# Decisões do projeto

Fonte única das decisões. Cada decisão aparece uma vez, aqui. Os outros documentos apontam para cá.
Atualizado em 30/12/2026: jornada de aprendizado (seção 12), em pacotes; o primeiro muda o treino (T2, T12), a ordem dos spots (D18) e o fim do treino. No mesmo dia, à noite, depois do primeiro teste no celular: Treino livre sem modos (D5, seção 5), fichas no raise e no call (T12), parar e continuar um passo (T11, seção 12), Evolução só com o que abriu (seção 6). Antes: em 29/12/2026, seis spots novos e o primeiro contra 3bet (D8, D17). Antes, no mesmo dia: ranges base publicados (D9). Antes: em 28/12/2026, BTN vs UTG no lugar de BB vs UTG (D8). Antes: em 26/12/2026, ranges base no lugar dos de exemplo (D9). Antes: em 24/12/2026, redesign aprovado pelo usuário, com os modos Estudo e Desafio. Antes: feedback da primeira semana de uso (fase 3) em 22/12/2026, plano v2 em 19/12/2026.
O redesign está em `planos/redesign/redesign.md`: lá ficam o comportamento e a aparência das telas; aqui, as regras. Ele chega em sessões (R1 a R5, em `fases.md`), então o app publicado pode ainda mostrar a tela antiga de uma regra que já mudou aqui.

## 1. Produto e escopo

| # | Decisão | Status |
| --- | --- | --- |
| D1 | App estático, pessoal, sem login e sem servidor. O progresso fica no navegador (seção 7). Hospedado no GitHub Pages, repositório público. | Fechada |
| D2 | Foco: cash 6-max, 100bb, pré-flop. 9-max, MTT, banco de dados e sincronização ficam para a fase 4. ICM e pós-flop fora de escopo por enquanto. | Fechada |
| D3 | Mobile first, Android (Chrome). Responsivo no PC. | Fechada |
| D4 | Sem PWA. No Android o Chrome não apaga o armazenamento por inatividade (a regra de 7 dias é do Safari/iPhone). O app pede armazenamento persistente com uma linha (`navigator.storage.persist()`) e oferece exportar/importar o progresso. Atalho na tela inicial funciona pelo menu do Chrome sem PWA. | Fechada |
| D5 | **O usuário não escolhe modo** (30/12, à noite). O treino livre e a base da jornada têm o range à mão e as frequências nos botões. Os outros passos da jornada são de memória: certo ou errado a cada mão, sem range e sem frequências. Por dentro continuam sendo *estudo* e *desafio*, que é como o progresso está salvo e como este documento os chama. **Os dois contam na evolução**, menos a mão respondida com o range aberto (T3). O Desafio substitui o modo prova, e o ajuste "Correção" some. | Revista (30/12) |
| D6 | A referência do relatório é o próprio range do spot. Range de referência separado fica para a fase 3, se fizer falta. | Padrão adotado (sem resposta) |

## 2. Ranges e spots

| # | Decisão | Status |
| --- | --- | --- |
| D7 | Ranges de fontes gratuitas, personalizados pelo usuário, todos no repositório público em `data/spots/`. Não existe "range privado". | Fechada |
| D8 | Spots, todos 100bb. Open: UTG, CO e BTN (2.5x) e SB (3.5x, misturando raise e call). Contra open de 2.5x: BB vs BTN e BB vs CO (3bet para 13bb), BTN vs CO e BTN vs UTG (3bet para 8.5bb). Contra 3bet: UTG vs 3bet do BTN (4bet para 23bb). O all-in não tem botão: soma no raise (no UTG vs 3bet ele pesa em AKo, 20%, e KK, 15%). O BB vs UTG saiu em 28/12: o usuário queria o BTN desde o começo. Os desafios jogados nele continuam guardados, mas não aparecem na evolução. | Revista (29/12) |
| D9 | Os ranges de exemplo, escritos pelo Claude só para validar o app, saíram em 26/12. Os três spots agora usam um **range base**, com frequências de três casas decimais (o all-in, quase zero, soma no raise), que o usuário vai personalizar. Publicação aprovada pelo usuário em 29/12. | Revista (29/12) |
| D10 | Formato: YAML, um range por ação em notação padrão, frequência opcional (`A5s:0.5`). Detalhes em `formato-de-ranges.md`. | Fechada |
| D17 | **Contra 3bet, só as mãos do seu open** (29/12). O spot aponta para o open da mesma posição (`reach`), e só chegam nele as mãos que você aumentou lá. A frequência do open é simplificada como qualquer range (seção 3). Mão que você não abre não é sorteada em nenhum modo, não é vizinha de ninguém na borda e aparece apagada na grade. No Easy, a mão aberta metade das vezes sai com metade do peso; na borda, o peso continua igual entre as mãos. Mudou o open, mudam as mãos do 3bet: uma mão nova no open cai em fold contra o 3bet até ser escrita nele. | Fechada |
| D18 | **Uma ordem só de spots** (30/12), em todas as telas, a de aprender: open do BTN, open do UTG, BB vs BTN, BTN vs UTG, open do CO, BB vs CO, BTN vs CO, open do SB e UTG vs 3bet. Começa por abrir o pote com o range mais largo e o mais estreito, e passa logo para as defesas, sem três opens seguidos. Fica em `data/jornada.yaml`; spot fora da lista aparece no fim. É a mesma ordem em que a jornada abre os spots (seção 12). Os títulos por tipo na lista de spots saíram, porque quebrariam a ordem. | Fechada |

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
| D13 | Tempo: cada decisão grava o tempo. Acerto acima de `slowDecisionSeconds` (padrão 5 s) conta como **acerto lento**: certo, mas ainda não automatizado. Não muda a pontuação. Não haverá modo cronometrado; o número de acertos lentos aparece no fim da sessão, e eles não viram leak (seção 6). Na tela, o acerto lento mostra só um ⏱ com o tempo. | Fechada |

## 5. Borda e modos de sorteio

**Modo fácil**: sorteia qualquer combo do baralho (classe pesa pelos combos: par 6, suited 4, offsuit 12). Sem filtro de folds triviais.

**Modo difícil**: sorteia, com peso igual, as células com nível de borda ≤ N. N de 1 a 3, padrão 2.

As dificuldades (24/12): **Easy** (o modo fácil), **Medium** (N = 3), **Hard** (N = 2) e **Insane** (N = 1). O treino livre começa em Medium.

**Treino livre** (30/12): 10, 30, 50 ou 100 mãos, ou até você parar. Padrão 30.

**Como as mãos saem**, nos passos da jornada e no treino livre com fim. Sem fim não há o que dividir, então cada mão é sorteada na hora:

- Metade das mãos é de fold, metade é de jogo, pela ação dominante. Em spot com call e raise, as mãos de jogo se dividem entre os dois.
- Vários spots: cada um recebe o mesmo número de mãos (30 em 3 spots = 10 de cada).
- Uma mão só se repete no mesmo spot depois que todas as daquele tipo já saíram.
- A ordem é embaralhada. Se fold e jogo se alternassem à vista, daria para acertar sem olhar as cartas.
- **Só se compara com a mesma dificuldade**: 90% no Easy e 90% no Insane não são o mesmo número. A seta do resultado, a mira de última e média e os acertos dos cartões da Evolução usam só os treinos na dificuldade do mais novo. O mapa de erros e os leaks somam todos, porque olham mão a mão. No gráfico "Acerto por treino", uma letra na barra diz a dificuldade quando há mais de uma.
- No Easy, a metade de fold continua: sem ela sobrariam poucas mãos de jogo para medir. Spot sem borda joga sempre como no Easy.
- "Treinar de novo", no resultado, repete os spots, o número de mãos e a dificuldade do que acabou.

Algoritmo da borda, sobre o range simplificado:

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

1. **Quem você foi na mesa** (24/12): uma ficha de pôquer com o placar, um anel que enche até a porcentagem de acerto e a seta que compara com a sua média (veja Evolução). A ficha gira enquanto conta e para com um personagem, um de oito (30/12), nesta ordem:
   - **Erros para um lado só**: **Tartaruga** e **Avestruz** (tight), **Guaxinim** e **Polvo** (loose), **Preguiça** (passive), **Touro** (aggressive). O segundo dos dois primeiros pares é o exagero: 40% ou mais das mãos que cabiam. Um lado só dá nome com 3 erros ou mais, 5% das mãos do treino, 60% dos erros, sem empate e sem a mira apontar para o lado oposto. Vem antes do acerto: 27 de 30 com três folds a mais é Tartaruga.
   - **Raise de menos ou de mais, mesmo sem erro**: quando raise e call são os dois aceitos, dá para acertar tudo e nunca atacar. Nas mãos em que você entrou no pote, soma quantos raises o range daria. No máximo 60% disso é Preguiça, no mínimo 150% é Touro, sempre com 3 raises de diferença. Simulado com 200 treinos de 30 mãos por spot, quem mistura certo leva um destes em até 3% das vezes.
   - **90% de acerto ou mais**: **Tubarão**. Passa a querer dizer acertar e atacar na medida.
   - **Nenhum padrão**: **Camaleão**.

   Com menos de 10 mãos aparece só o placar. A animação toca só na primeira vez.
2. **Direção do erro**, contando só os erros. Termos em inglês (22/12), como o usuário fala:
   - *Tight*: foldou onde o range joga.
   - *Loose*: jogou onde o range folda.
   - *Passive*: pagou onde o range só aumenta.
   - *Aggressive*: aumentou onde o range só paga.
   No fim do treino aparece na mira da última, com a sua média vazada. Com mais de um spot, a mira só fala de tight e loose. O mapa de erros fica só na Evolução: um desafio costuma ter poucas mãos para ele.
3. **Mãos para rever**, em dois grupos: **Erros** (grosseiros primeiro) e **Acertos para rever** (ações aceitas e acertos lentos). Cada mão mostra só a troca: a sua ação riscada e a do range, ou o tempo. Uma barra vertical diz o tipo pela cor: coral = erro grosseiro, coral apagado = marginal, azul = aceita, cinza = lento. Tocar na mão abre a gravidade, as frequências e a linha da mão.
4. **Estudar os erros**: um estudo só com as mãos erradas da sessão, cada uma no seu spot e uma vez, a mais errada primeiro. Errou de novo, ela volta depois de mais duas mãos. Mão que você já acertou duas vezes seguidas depois do erro fica de fora. Com menos de 8 erros (30/12), completa com as ações aceitas que o range usa pouco (até 35%) e depois com os acertos lentos. Sem erro nenhum, o botão vira "Rever acertos" e fica em segundo plano.

**Tendência** (22/12), por spot:

- *Tight* = erros tight ÷ mãos em que a ação dominante do range não é fold.
- *Loose* = erros loose ÷ mãos em que a ação dominante é fold.
- *Passive* e *aggressive*, só em spots com call e raise: erros passive ÷ mãos de raise; erros aggressive ÷ mãos de call.
- Cada taxa mostra também "x de y". O lado com a taxa maior dá a frase "Você está tight" (ou loose). Taxas iguais: "equilibrado".
- Por que taxa e não contagem: no modo fácil a maioria das mãos é fold, e contar erros faria qualquer um parecer loose.

### Evolução (24/12)

Substitui a tela de progresso, o mapa de erros por mão e "Treinar estas mãos". Responde três perguntas: para que lado eu erro (**Mira**), onde no range (**Mapa de erros**) e o que corrijo primeiro (**Leaks**).

**O que entra na conta**

- Estudo e desafio (30/12), menos a mão respondida com o range aberto. O estudo jogado antes de 30/12 não dizia se o range estava aberto, então fica de fora.
- "Estudar os erros" e os treinos de leak contam no mapa e nos leaks, mas não no acerto: são só as mãos em que você tropeça, e puxariam o número para baixo.
- **Só aparecem os spots que a jornada abriu e os que já têm mãos jogadas** (30/12). Os outros entram quando abrirem.
- Período: 7 dias, 30 dias ou tudo (padrão 30 dias). Os leaks olham sempre todo o histórico.
- Só mãos da `version` atual do range (C7).
- Treino encerrado antes do fim conta do mesmo jeito. No gráfico "Acerto por treino" só entra treino com 20 mãos ou mais.
- **Última e sua média** (30/12, no lugar de antes e agora): uma regra só em todas as telas. A última sessão do spot contra a média de todas as anteriores do período, na mesma dificuldade. Com menos de 20 mãos de um dos lados, não compara. Diferença de até 10 pontos é "na sua média": em 30 mãos, isso é acaso.

**Mira**: o centro é o range.

- Posição: horizontal = taxa loose − taxa tight; vertical = taxa aggressive − taxa passive, cada uma puxada para o centro como se houvesse 8 mãos certas a mais. O desenho trava em ±36 pontos.
- Tamanho da mancha: taxa total de erro. Quem erra muito para os dois lados fica no centro, mas com mancha grande.
- Spot sem call só tem a horizontal.
- Menos de 8 mãos de fold ou menos de 8 de jogo na última sessão: sem veredito, só "x de y".
- *Passive* e *aggressive* só entram com 5 mãos de raise e 5 de call. Um treino no BB tem só 7 ou 8 de cada, e um erro sozinho já virava "passive": por isso a conta vertical é puxada para o centro (24/12). Abaixo de 5, o ponto não sai do centro na vertical.
- Em uma frase (início e evolução): o lado mais longe do centro, a partir de 6 pontos e com 3 erros ou mais. Mais perto que isso: "Você está perto do range", ou "Você erra para os dois lados" se a taxa total de erro passa de 15%.

**Todos os spots** (24/12): cada mapa é de um range, então esta página não tem mapa próprio. Tem um cartão por spot com o mapa em miniatura, na ordem de aprender (D18). Tocar abre o spot, e "Todos os spots", no alto, traz de volta. A mira desta página mostra só os 3 últimos spots treinados (30/12): com nove, os pontos viravam um borrão. O acerto de todos está nos cartões.

**Mapa de erros**: a grade colorida pelo lado do erro.

- **Trancado até 60 mãos** no spot, no período: o mapa aparece fora de foco, com um cadeado e um anel que enche (30/60). Com menos mãos seriam só pontos soltos.
- **Só a mão errada tem cor** (30/12). Antes ela também pintava as vizinhas, e parecia erro onde não houve. A cor é o lado em que a mão mais errou. Vizinhas de família erradas para o mesmo lado são unidas por uma faixa: três mãos soltas viram um problema só.
- Força = erros desse lado ÷ (vezes que a mão caiu + 1,5). O 1,5 evita que um erro em uma mão só pinte com força total. Acertar a mão clareia a cor.
- **Tocar numa mão** apaga o resto e acende, com as cores do range, o caminho dela até onde a ação muda: pares nos pares, Ax e Kx no kicker, as outras na diagonal. Tocar de novo devolve o mapa.

**Leaks**: um leak é família de mãos + lado + spot. Só contas, sem IA: as mesmas mãos dão sempre o mesmo resultado.

- **Famílias**, cada mão em uma só, sempre separando suited de offsuit: pares altos (AA a JJ), médios (TT a 77) e baixos (66 a 22); Ax; broadways (duas cartas de T a K); Kx; conectores suited (vizinhas ou com um buraco: 98s, 97s); Qx e Jx; suited baixas e offsuit baixas (o resto).
- Taxa = erros daquele lado ÷ mãos da família em que aquele erro era possível, como na tendência.
- **Abre** com 3 erros nas últimas 15 mãos em que aquele erro era possível (30/12, antes 3 erros e 20% no período).
- **Ordem**: erros esperados a cada 100 mãos do baralho naquele spot = taxa × combos das mãos da família até o nível 2 de borda em que aquele erro é possível. Uma família que aparece muito passa na frente de uma rara. Fala de frequência, não de dinheiro (D12).
- **Fecha** com 9 acertos nas últimas 10 mãos, em pelo menos dois dias diferentes. Acertar tudo logo depois de ver a resposta é memória curta; no outro dia, não.
- **A barra** de cada leak tem 9 casas e enche com os acertos que já valem para fechar. Cheia num dia só, pede mais uma mão em outro dia. Um erro novo pode esvaziar parte dela.
- **Corrigido**: o que fechou nos últimos 30 dias, com a data. Se voltar a errar, abre de novo.
- **Um cartão por spot e lado** (30/12): "Open do BTN: fold demais", com as famílias dentro. A ordem soma os erros esperados das famílias.
- **Reforçar** treina a família até o nível 2 de borda: 15 mãos para uma família, 20 para várias. Tocar numa família treina só ela.
- **Reforço** (30/12), no Início: o maior leak aberto, os outros em linha e **Um pouco de tudo**, 20 mãos, metade dos leaks e metade da borda de cada spot. Mão errada volta depois de mais duas.

Os limites (3 em 15, 9 em 10, dois dias, 20 mãos e 10 pontos) são palpites para calibrar com o uso.

Depois:

- **Mistura**: nas células mistas, a parcela de cada ação que você escolheu vs a esperada, por spot, só com 20+ decisões em mãos mistas. Responde "estou mixando certo?".
- Repetição espaçada de verdade (peso por data do erro).

Por que mudou em relação ao plano anterior: a comparação de frequência agregada (seu fold % vs o do range) precisa de muitas mãos para não ser ruído, e é sensível ao modo de sorteio. Contar a direção dos erros, e dividir cada lado pelas mãos daquele lado (tendência), dá a mesma resposta prática e não depende do modo de sorteio. A matriz de confusão saiu porque a direção do erro diz a mesma coisa em linguagem de poker.

### Frequência (30/12)

Quem sempre escolhe a melhor ação acerta 100% e, mesmo assim, dá bem menos 3bet que o range: contra o open do UTG, 14% das mãos que joga, contra 35%. O acerto mão a mão não enxerga isso, e não deve: escolher a melhor ação continua certo para quem está aprendendo. Por isso é uma medida separada, no spot, na Evolução.

- **O que mostra**: das mãos em que você entra no pote, quanto é raise e quanto é call, ao lado do range. Só em spot com as duas ações.
- **Como na mesa**: o treino mostra tantas mãos de raise quanto de call, de propósito, e a conta direta daria sempre meio a meio. Cada mão pesa os seus combos no baralho, não as vezes que caiu.
- **Quando fala**: as barras aparecem com 60 mãos jogadas no pote, e a frase, com 120 e 10 pontos de diferença. Simulado, quem mistura certo leva uma frase errada em até 3% das vezes.
- Não tem nota e não barra nenhum passo da jornada.

### Quem já sentou na mesa (30/12)

Em "Todos os spots", os oito bichos com quantas vezes cada um apareceu. Os que faltam são silhueta. Cada treino é julgado de novo com a regra de hoje, então nada disto fica salvo.

## 7. Dados e publicação

- "Embutir no build": no `npm run build`, o Vite lê os YAML de `data/spots/`, converte para objetos e coloca dentro do JavaScript gerado em `dist/`. O site publicado não lê arquivos soltos; os ranges já estão dentro dele.
- Fluxo de edição: editar YAML → commit e push → o GitHub Actions roda os testes e o build → se passar, publica em 1 a 2 minutos; se falhar, o site continua na versão anterior e o Actions mostra o erro (ex.: `bb-vs-utg: A5s soma 1.20, máximo 1`).
- **Onde o progresso mora** (30/12): no IndexedDB, o banco do próprio navegador, no lugar de um texto só no localStorage, que tem limite de 5 MB e era regravado inteiro a cada mão. São três listas, `sessoes`, `maos` e `passos`, cada linha com o seu id: é o formato de três tabelas, e o backup exportado é igual. Nada calculado é guardado (acerto, leaks, mapa): tudo sai das mãos. Um banco de verdade, no futuro, recebe essas listas como estão.
- Na primeira abertura, o app copia o progresso antigo para o banco e **não apaga** a cópia do localStorage. Se o navegador não abrir o banco, o app avisa e continua salvando no localStorage.
- **Apagar tudo** (30/12), em Ajustes: diz quantas mãos saem, oferece o backup e só libera o botão depois de digitar "delete". Durante 7 dias dá para desfazer.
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
| C4 | **Borda com vários spots**: no treino sem fim, o spot é sorteado primeiro, com peso igual, e depois a mão dentro dele. Nos outros, os spots dividem as mãos por igual (seção 5). Se um dos spots escolhidos não tem borda, o treino livre sorteia qualquer mão, como no Easy. |
| C5 | **Mãos para estudar**: uma linha por mão e spot, com quantas vezes você errou. Mão com erro e acerto lento aparece uma vez só, como erro. |
| C6 | **Importar progresso junta, não substitui**: sessões do arquivo entram ao lado das que já existem; importar o mesmo arquivo duas vezes não duplica nada. |
| C7 | **Mudou a `version` do range**: a evolução mostra só decisões da versão atual. As antigas continuam guardadas e o app diz quantas são. |
| C8 | **Cada mão é salva na hora**: fechar o app no meio da sessão não perde as mãos já jogadas. |
| C9 | **Gravidade em decisões antigas**: decisões salvas antes de 22/12 guardam a gravidade da regra antiga (nível 1 ou 2 = borda). Não recalculamos: eram 3 dias de uso com ranges de exemplo. |
| C10 | **Sessões antigas entram como desafio** (24/12): o formato salvo ganhou o modo da sessão, e tudo o que foi jogado antes disso vira desafio, para a evolução não nascer vazia. Foram jogadas em outras condições, mas saem da conta sozinhas quando os ranges de exemplo forem trocados (C7). |
| C11 | **Formato 4 do progresso** (24/12): o desafio guarda quantas mãos foram pedidas e a dificuldade. Os anteriores viram 30 mãos e Hard. |
| C12 | **Formato 5 do progresso** (30/12): três listas (seção 7). A sessão ganhou o tipo (treino livre, jornada ou reforço) e a mão, se o range estava aberto e as frequências do range na hora. Tudo o que veio antes é treino livre. |

## 10. Tela de treino (22/12, revista em 24/12)

| # | Decisão |
| --- | --- |
| T1 | **Layout fixo**: a tela não troca mais da mesa para o range. Mesa, cartas e botões ficam no mesmo lugar antes e depois de responder. |
| T2 | **Range num puxador, só no estudo** (30/12, antes um botão): uma aba com seta à esquerda, ao lado das cartas. Um toque abre, e arrastar traz a grade junto com o dedo, sobre a mesa desfocada, com as cartas à vista. A área de toque avança para dentro da tela, porque a borda é do gesto de voltar do Android. Fecha no puxador, na mesa, com Esc ou com o voltar do Android. Toda mão começa com ele guardado. Aberto, segura o avanço automático. A mão atual só ganha destaque na grade depois de responder. |
| T3 | **Mão respondida com o range aberto não conta na evolução** (30/12): abrir antes de responder é estudar, não medir. Abrir depois da resposta não muda nada. |
| T4 | **Nota nos botões, só no estudo**: depois de responder, cada botão mostra a própria nota (✓✓, ✓ ou ✗) com a frequência, e o tocado ganha um contorno. No meio da mesa, só a nota ("✗ Erro grosseiro"). A **linha da mão** (a mesma carta alta e tipo, até 7 mãos de kicker vizinho; em pares, os pares vizinhos) aparece no pé das cartas, só no erro; em Ajustes dá para mudar para nunca ou sempre. Na pausa ela sempre aparece. |
| T5 | **Avançar sozinho** (ligado por padrão, chave em Ajustes): acerto passa para a próxima em 1 s, erro em 1,3 s. Os tempos se ajustam de 0,5 a 3 s no acerto e de 0,5 a 5 s no erro. Com a chave desligada, uma seta à direita das cartas chama a próxima. |
| T6 | **Pausa, no estudo e no desafio** (24/12): botão no alto, toque na trilha, puxar a mesa para a direita, P no teclado, voltar do Android ou sair do app. O tempo para, e a trilha vira uma fita com as mãos jogadas. Tocar nela, puxar a mesa de lado ou usar ← e → anda nas mãos, só para ler. Um botão só leva de volta à mão atual. Para os lados, o dedo só anda no tempo: o range não depende mais disso. |
| T7 | **Treino de memória** (o desafio; antes modo prova): diz certo ou errado a cada mão, e deixa voltar. Sem range, sem linha da mão e sem frequências: isso é estudo. |
| T8 | **Última configuração**: o treino livre volta com os spots, a dificuldade e o número de mãos da última vez. Os Ajustes guardam avançar sozinho e os tempos, a linha da mão, arrastar as cartas e vibrar, só no aparelho. |
| T9 | **Cores**: as do redesign (`planos/redesign/redesign.md`, seção 6). Uma cor por ação, usada só para ela: fold cinza-azulado, call verde, raise vermelho, all-in vinho. Mesa verde no estudo, azul no desafio. Nenhuma linha entre as mãos do range: só a cor separa. |
| T10 | **No alto do treino** (24/12): só fechar, a trilha e a pausa. Nada escrito, em treino nenhum (30/12): o número da mão e o nome do spot aparecem só na pausa. Reconhecer o spot pela mesa faz parte do treino. |
| T11 | **Recarregar não perde o treino** (24/12): o celular pode recarregar a página ao sair do app e voltar. Desde 30/12 fica guardado no aparelho: fechar o app também não perde, e ele volta na mesma mão. Um passo da jornada parado e um treino livre têm cada um o seu lugar, e um não apaga o outro. |
| T12 | **O gesto é o da mesa** (30/12), igual no dedo e no botão. Fold: as cartas vão para a esquerda, viram de costas e somem, e a mão fica pequena ao lado da nota. Call e raise: as cartas ficam paradas e quem anda são as fichas, uma verde no call e um punhado de vermelhas no raise. Elas saem de perto das cartas, seguem o dedo e caem no feltro. |
| T13 | **Botões do fim** (30/12): "Estudar os erros" primeiro e "Treinar de novo" ao lado, que repete o mesmo treino. Quem parou no meio não vê "Treinar de novo". Num passo da jornada: "Seguir a trilha" para quem passou, "Ver a próxima montanha" para quem dominou o spot, "Tentar de novo" para quem não passou. |

## 11. Para depois

- **Primeira mão guiada**: sem textos fixos na tela, arrastar as cartas, abrir o range e pausar para rever precisam ser ensinados uma vez.

## 12. Jornada (30/12)

A próxima etapa do app, em cinco pacotes: treino e ordem; dados e contas; reforço; jornada; bichos e frequência. Cada pacote traz as suas decisões para cá quando entra.

### Os passos (30/12)

Cada spot é uma montanha, e os spots abrem um a um, na ordem de D18. Os passos têm sempre 30 mãos:

| Passo | Mãos | Range à mão | Passa com |
|-------|------|-------------|-----------|
| Base | do spot, Medium | sim, conta como estudo | jogar até o fim |
| Subida | do spot, Medium | não | 24 de 30 |
| Cume | do spot, Hard | não | 24 de 30 |
| Travessia | 15 do spot e 15 dos anteriores, Medium | não | 24 de 30, e 11 de 15 no spot novo |
| Insane | do spot, Insane; só depois de dominar | não | 24 de 30. É medalha: não abre nem fecha nada |

- **Dominar** é vencer o último passo, e isso abre o spot seguinte. O primeiro spot não tem travessia, porque não há com o que misturar.
- **Base em duas partes** nos ranges mais difíceis de decorar: primeiro as offsuit, depois suited e pares. São os que têm `duasPartes` em `data/jornada.yaml`.
- **Dá para pular a base** e ir direto à subida. Quem já sabe o range não precisa provar que leu. Vencer um passo vale pelos de trás.
- **Aceita conta como acerto**, como no resto do app.
- **Parar no meio** (30/12): o X volta para o Início, sem resultado. O passo espera na mesma mão, com um anel no botão de iniciar, mesmo que você feche o app ou faça um treino livre antes de voltar. Começar outro passo descarta o que estava parado; as mãos jogadas ficam no histórico.
- **Anteriores na travessia**: os que mais se confundem com o spot novo, escritos em `data/jornada.yaml` (`mistura`), e do quinto spot em diante também aquele em que você mais erra.
- **Spot novo no meio da jornada** não fecha o que já estava aberto depois dele.
- **14 dias sem treino** esfriam um spot dominado: a faixa perde a cor e diz há quantos dias. Ele nunca volta a fechar, porque punir quem viajou não ensina nada. Range que muda depois também não tira o que foi vencido.
- **Spot na névoa**: o range fica à vista, porque esconder conhecimento não ajuda. O que espera é o treino. Reforço e treino livre usam só os spots abertos.
- **Quem já usava o app começa do zero**, com todo o histórico guardado. As mãos antigas não dizem se foram jogadas numa sequência que passaria.
- **Ajustes** tem "Abrir todos os spots", que libera o treino livre e o reforço sem mexer na jornada, e "Recomeçar a jornada", que apaga só os passos.

### A tela (30/12)

- **O Início é a jornada**, uma cena só: a montanha do spot atual, a trilha, a ficha, a próxima parada vazia e, na base, a barraca (Reforço), o botão de iniciar e a mesa (Treino livre).
- **Treino livre** (30/12) é a mesa na base da montanha: em cima dela, só as fichas dos spots abertos. Tocar põe ou tira. Dificuldade e mãos ficam à vista, sem janela. O range não aparece aqui, só no puxador durante o treino.
- **Cada spot tem uma ficha de valor fixo**, e é ela que anda por todos os passos: 10, 25, 50, 100, 500, 1K, 5K, 25K e 100K, na ordem de D18. Tocar nela abre os passos.
- **O céu diz a altura**: entardecer na base, noite na subida, quase manhã no cume, sol na travessia. A tela não escreve isso.
- **Iniciar fica sempre no mesmo lugar**, para o dedo achar. Com um passo no meio, um anel mostra quanto já foi.
- **Spots** é uma trilha de faixas de paisagem, sem títulos: dia claro com a ficha para o dominado, o céu do passo atual para o que está aberto, névoa para os outros.
- **Aro de ouro na ficha** (30/12): é a medalha do Insane. Medalha só por domínio; bicho de erro não é prêmio.
- **Saudação e nome saíram**, e a semana foi para a Evolução.
- **Os passos falam da experiência, não da regra** (30/12): "Conheça o spot", "Jogue de memória", "Encare as mãos difíceis", "Misture com o que já sabe". Mãos, dificuldade e nota para passar não aparecem antes; quanto faltou aparece no resultado de quem não passou.
- **Resultado de um passo**: "passou" ou quantos acertos faltaram. Quem passou segue para o próximo passo; quem não passou tem "Estudar os erros" primeiro.

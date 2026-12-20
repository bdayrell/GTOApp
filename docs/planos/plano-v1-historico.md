# Plano: app de treino de ranges pré-flop

Dec 12, 2026 · @Bruno

**Versão 1, substituída em 19/12/2026 pelo [Plano v2: decisões do app de treino pré-flop](https://claude.ai/artifact/6ddBdU2GfjgUroVHtB6zPd).** Este documento fica como histórico das suas anotações.

## Resumo

Recomendo um app web estático em TypeScript (Vite), instalável no celular como PWA, com spots e ranges em arquivos YAML no repositório, a lógica de treino isolada da interface e coberta por testes, e o progresso salvo no navegador com exportação para backup. O MVP cobre 3 spots de cash 6-max a 100bb, modos fácil e difícil, mãos mistas e um relatório de vazamentos por spot.

O conceito é bom e viável como projeto pessoal. Os riscos reais não estão no código, e sim em quatro definições que hoje estão abertas: de onde vêm os ranges (e se podem ficar num repositório público), como avaliar uma resposta em mão mista, o que exatamente é a "borda" do range e contra o que o relatório compara. Este plano propõe uma resposta para cada uma, e a seção Perguntas lista o que só você pode decidir.

Um ponto de partida honesto: para um amador em cash de stakes baixos, decorar ranges de solver com dezenas de mãos mistas tem retorno menor do que dominar um range simplificado e consistente. O app deve suportar frequências, mas eu começaria treinando ranges arredondados (ações puras sempre que uma ação passa de \~80%) e só depois ligaria as mistas.

## Crítica dos requisitos

Os requisitos estão bons como intenção, mas vários deles ainda não são implementáveis sem uma regra explícita. Abaixo, o problema de cada um e a proposta.

| Requisito | Problema | Proposta |
| --- | --- | --- |
| "BB vs UTG" como spot | Um spot não é só posições. A defesa do BB muda com o tamanho do open (2x vs 3x), o stack (100bb vs 40bb), o rake e o tamanho do 3bet. Dois "BB vs UTG" diferentes vão colidir. | O spot carrega formato, stack, histórico da ação com tamanhos e as ações disponíveis com tamanho. O id inclui isso: `bb-vs-utg-2.5x-100bb`. |
| Modo difícil pega a "borda" | "Casas de distância" precisa de uma geometria. Na grade 13x13 os vizinhos de A5s incluem A6s e A4s, mas também 55 (na diagonal das pares) e K5s. Com 3 ações (fold, call, 3bet) há bordas entre call e 3bet também. E uma mão mista já é borda por definição. | Regra formal na seção Modos. O seu exemplo (A5s dentro, A6s fora, treinar de A3s a A8s) vira "distância até 2". |
| "Não posso sempre tomar a mesma ação em mãos mistas" | Uma única resposta numa mão 50/50 não pode ser julgada certa ou errada. Só o padrão ao longo de muitas repetições pode, e por mão isso exige amostra grande demais (10 repetições dão margem de erro de ± 30 pontos). | Duas opções na seção Pontuação: um número aleatório (RNG) na tela que torna cada decisão julgável, ou avaliação leniente por mão com diagnóstico agregado por spot. |
| Comparar com "valores de referência" | Não está claro se a referência é o próprio range que você treina ou um segundo range (ex.: o seu simplificado contra o do solver). | MVP: a referência é o range do spot. Fase 3: range de referência opcional por spot. |
| "Foldando muito no BB?" | Se o modo difícil só sorteia mãos de borda, o seu % de fold na sessão não é comparável ao % de fold do range inteiro. | O relatório compara o que você fez com o que o range faria nas mesmas mãos sorteadas, ponderado por combos. |
| JSON, YAML ou variável JS | Abrir o `index.html` direto do disco (file://) bloqueia a leitura de arquivos JSON/YAML pelo navegador. JSON não aceita comentários e é ruim de editar à mão. | YAML no repositório, embutido no app na hora do build. O app final abre offline e o YAML é validado por testes. |
| Repositório público | Ranges comprados ou exportados de ferramentas pagas costumam ter termos que proíbem redistribuição. Publicar no GitHub é redistribuir. | Separar ranges públicos (seus) de privados (importados no navegador ou num arquivo fora do git). Ver seção Origem. |
| Progresso em storage | No iPhone, o Safari apaga o armazenamento de um site não usado por 7 dias, a menos que ele esteja instalado na tela inicial. | Instalar como PWA e oferecer exportar/importar progresso em arquivo. |
| Rapidez (está no contexto, não nos requisitos) | Você quer ganhar velocidade, mas nada mede isso. | Registrar o tempo de cada decisão desde o MVP, e um modo com cronômetro na fase 3. |
| Expansível para 9-max e MTT | MTT pré-flop depende de stack efetivo e ante, e no fim de ICM. Generalizar tudo agora atrasa o MVP. | Deixar no modelo os campos que custam pouco (formato, posições, stack, ante) e não implementar nada de MTT antes da fase 4. |

Dois requisitos implícitos que faltam: o que acontece quando você edita um range que já tem histórico de treino (o histórico antigo deixa de valer para a versão nova), e se você quer o feedback logo após cada mão ou só no fim (treino "modo prova").

## Perguntas para você

Cada pergunta tem uma resposta padrão. Se você não responder, o plano segue com ela.

1. **De onde vêm os ranges?** Escritos por você, de um curso ou livro, de um site pago (GTO Wizard, Upswing etc.) ou de um solver que você roda? R: Ranges serão obtidos de algumas fontes, mas nenhuma paga. Poderei personalizá-los. A princípio, ranges meus no repositório.
2. **Como avaliar mãos mistas?** (a) RNG na tela: o app sorteia 0 a 99 e a ação certa depende do número, como se faz na mesa. (b) Leniente: qualquer ação com frequência relevante conta como certa, e o relatório mostra se você mistura na proporção certa. R: (b) Qualquer ação conta como certa, o relatório mostra se eu misturo na proporção certa. Isso tem um risco, ações que tem 50/50% de frequência se misturam com ações com 4/16/80 por exemplo. Eu já vi um solver mostrando double check para a melhor solução e check para uma solução aceita. Entendo que o relatório final irá absorver as frequências, e aceito isso, mas eu quero que você elabore melhor esse algoritmo para não contar uma frequência 4% como válida (por exemplo). Estou pensando no melhor threshold ,não tenho a resposta, talvez aqui você me ajude. Ah, olhando agora, acho que você já propôs algo parecido em "simplificar" os ranges, e isso eu achei legal, acho que faz sentido pra mim.&#32;
3. **A referência é o mesmo range que você treina?** Ou você quer treinar um range simplificado e comparar com outro mais completo? Padrão: o mesmo, no MVP.
4. **Quais spots no MVP?** Sugiro BB vs UTG open, BTN open (RFI) e SB open. Tamanhos padrão: open 2.5x, 3bet do BB para 11bb, 100bb. Você joga com esses tamanhos? Qual o seu stake e rake? R: Eu jogo com esses tamanhos, ótimo. Eu não sei te falar meu stake e rake, mas eu jogo GGPoker.&#32;
5. **Feedback após cada mão ou só no fim?** Padrão: após cada mão, com opção "modo prova".
6. **Você programa?** Se sim, você vai revisar código TypeScript. Se não, o plano muda pouco, mas os testes e as instruções para o Claude Code ficam ainda mais importantes, porque eles são a sua forma de verificar. R: Eu só faço o básico e não entendo de TypeScript, então considere que não programo.
7. **Celular: iPhone ou Android?** Muda o cuidado com o armazenamento (o Safari é o mais agressivo).R: Android. Eu não gosto muito de PWA, mas é um trade-off justo, avalie novamente e me diga.
8. **Editar ranges pelo celular é necessário?** Padrão: no MVP você edita os arquivos YAML (no PC ou pelo Claude Code). Um editor visual de grade no app vem na fase 3, e o que for editado lá fica no navegador até você exportar. R: excelente alternativa de editar no YAML, entretanto, não entendi como você pensou em embutir ele no build, talvez eu não tenha background de CI/CD suficiente para isso.

## Arquitetura e stack

A decisão central é separar o "motor" de treino (TypeScript puro, sem tela) da interface. Toda regra de poker e de pontuação fica no motor, que é testado sem abrir o navegador. A interface só mostra e coleta respostas.

*Diagram: O motor concentra as regras; a tela só mostra e coleta (arquitetura · dados, motor, interface e progresso)*

Os ranges entram no motor por dois caminhos (YAML no build ou colados no app), e só o motor sabe pontuar; a interface conversa com ele e com o progresso salvo.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| Linguagem | TypeScript | Tipos pegam erros no modelo de dados, e o Claude Code trabalha muito bem com TS. |
| Build | Vite | Gera um site estático em `dist/`, embute o YAML no bundle e roda local com `npm run dev`. |
| Interface | Preact (ou Svelte) | Leve (cerca de 4 KB), componentes simples. HTML puro com JS funciona, mas a tela de treino tem estado suficiente para justificar um framework pequeno. React completo seria exagero. |
| Dados | YAML em `data/`, validado por esquema (Zod) | Comentários, fácil de editar, erro claro quando um range está mal escrito. |
| Persistência | localStorage com versão de esquema | Suficiente para o volume (poucos MB). IndexedDB só se o histórico crescer muito. |
| Offline e celular | PWA (vite-plugin-pwa) | Ícone na tela inicial, funciona sem internet e protege o storage no iPhone. |
| Testes | Vitest no motor, Playwright para 2 ou 3 fluxos | Ver seção Testes. |
| Deploy | GitHub Actions publicando no GitHub Pages | Cada push na `main` roda os testes e publica. |

Sobre "opções nativas do Claude": um Artifact do Claude serve bem para prototipar a tela de treino em minutos e validar a experiência no celular antes de escrever o app. Para o app em si, o repositório é melhor, porque os ranges ficam versionados, testados e editáveis por você fora do Claude.

Estrutura de pastas proposta:

```
data/
  spots/            # um arquivo YAML por spot (público)
  private/          # ignorado pelo git, para ranges de terceiros
src/
  core/             # motor: notação, grade, borda, sorteio, pontuação, relatório
  storage/          # progresso, migrações, exportar/importar
  ui/               # telas e componentes
tests/
  core/             # testes unitários do motor
  e2e/              # fluxos no navegador
CLAUDE.md           # regras do projeto para o Claude Code
```

## Modelo de dados de range e spot

Um spot é um arquivo YAML com o contexto completo da decisão e um range por ação, escrito na notação padrão de poker. Mãos não listadas caem na ação padrão (normalmente fold).

```yaml
id: bb-vs-utg-2.5x-100bb
name: BB vs open do UTG
format: cash-6max          # depois: cash-9max, mtt
stackBB: 100
ante: 0
hero: BB
history:                   # quem não aparece foldou
  - { pos: UTG, action: raise, sizeBB: 2.5 }
actions:
  - { id: fold }
  - { id: call }
  - { id: raise, sizeBB: 11, label: "3bet 11bb" }
default: fold
range:
  raise: "AA-QQ, AKs, AKo, A5s:0.5, A4s:0.5, KQs:0.25"
  call:  "JJ-22, AQs-A2s, KQs:0.75, KJs-K9s, AQo, ..."
source: "Meu range, adaptado do curso X (módulo 3)"
version: 3
tags: [defesa-bb, vs-open]
```

Regras do formato:

- **Unidade = 169 classes de mão** (AA, AKs, AKo...). Solvers trabalham por combo (A♠5♠ pode ser diferente de A♥5♥ por causa de bloqueadores). Simplificar para 169 é a escolha certa para memorização e perde pouco no pré-flop.
- **Frequência opcional** com `:0.5`. Sem número, é 100%. Por mão, a soma das ações não pode passar de 1, e o que sobra vai para `default`. O validador recusa o arquivo se passar. R: recusa o arquivo se passar?&#32;
- **Notação aceita**: pares e intervalos (`QQ+`, `99-55`), suited e offsuit (`A2s+`, `KTo+`, `T9s`), intervalos (`AQs-A2s`). É a mesma notação que se copia de Flopzilla, GTO+ e PioSOLVER, então importar de lá é colar texto.R: Excelente. Você consegue também gerar um documento com isso? talvez um readme ou claude.md para eu conseguir replicar e importar outros modelos com auxílio de ia?&#32;
- **Por que um range por ação e não uma grade completa**: é como os ranges são escritos e lidos, e o arquivo fica curto. Internamente o motor converte tudo para uma matriz 13x13 em que cada célula guarda as frequências de cada ação.
- **`version`** muda sempre que o range muda. O progresso salvo guarda `id` + `version`, então estatísticas de uma versão antiga não se misturam com a nova.
- **Coleções** (fase 3): um arquivo pode agrupar spots ("Defesa do BB", "Opens 6-max") para você escolher vários de uma vez.

Expansão: 9-max só troca a lista de posições do `format`. MTT usa os mesmos campos com `stackBB` menor e `ante`, e os spots de push/fold cabem no mesmo modelo (ações `fold` e `allin`). O que não cabe, e fica fora de propósito, é ICM e pós-flop. R: Nao pensaremos nisso por agora, vamos focar até a fase 3, mas obrigado por trazer.

## Modos fácil e difícil

O modo fácil sorteia qualquer mão com a probabilidade real do baralho. O modo difícil sorteia só mãos até N casas da borda do range, com N de 1 a 3 escolhido por você (padrão 2). R:OK.

**Sorteio no modo fácil.** Cada classe pesa pelo número de combos: par = 6, suited = 4, offsuit = 12. Isso imita a mesa, mas tem um efeito colateral: num spot de open do UTG, mais de 80% das mãos sorteadas serão folds óbvios (72o, J3o). Proposta: um filtro opcional "ignorar folds triviais" (mãos a mais de 3 casas da borda com fold 100%). R: Acho que isso complica muito. para  o MVP, vamos deixar isso de lado, estou resolvendo com o modo "difícil"

**Definição formal de borda**, aplicada sobre a grade 13x13:

1. A **ação dominante** de uma célula é a ação com maior frequência.
2. Uma célula é **mista** se nenhuma ação passa de 90% (limiar configurável).R: Configurável onde?&#32;
3. Uma célula é **borda** (distância 0) se for mista, ou se algum vizinho tiver ação dominante diferente. Vizinho = as 8 células ao redor (incluindo diagonais).
4. A **distância** de qualquer outra célula é o número de passos até a borda mais próxima, andando pelas 8 direções.
5. O modo difícil sorteia células com distância ≤ N, com o mesmo peso para todas (sem peso por combos, para não favorecer as offsuit).

No seu exemplo, com A5s dentro e A6s fora, as duas são borda (distância 0). A7s e A4s ficam a 1, A8s e A3s a 2. Então "de A8 a A3" é exatamente N = 2.

Três consequências que você precisa aceitar ou vetar:

- **Bordas entre ações que não são fold contam.** No BB, a fronteira entre call e 3bet entra no modo difícil. Acho correto, porque é onde estão os erros caros. R:OK
- **A grade tem vizinhanças estranhas.** A diagonal de pares encosta em suited e offsuit (AKs é vizinho de KK), e A5s não é vizinho de A5o. Isso é aceitável para treino, e é a mesma grade que você visualiza. A alternativa (distância por "família" de mão, ex.: só kicker do Ax suited) é mais precisa, mas mais complexa e não recomendo no MVP. R:Correto, vamos simplificar
- **Ranges com muitas mistas viram quase só borda.** Num range de solver com 40 mãos mistas, o modo difícil cobre boa parte da grade. Mais um motivo para treinar ranges arredondados primeiro. R: concordo. Existe algum script ou mesmo jogar no chat para simplificar o range?

R: Por fim uma crítica, o que tem mão mista é ok de considerar os 8 em volta N = 1. Mas a borda, por exemplo A5s 100% call e A6s 100% fold, eu não considero A8 e A3 no range difícil. nesse caso, para mim, N=2 consideraria apenas A4 a A7, considerando o N a partir da borda. Isso pode ser minoritário mas pode afetar a experiência. Avalie e considere o trade-off de complexidade vs. experiência. É importante ter o MVP simples mas quero que avalie melhor esse algoritmo de seleção. \


Fase 3: um terceiro modo, **"meus erros"**, que sorteia com peso maior as mãos que você errou recentemente (repetição espaçada). É provavelmente o modo mais útil para memorizar, mais até do que o difícil. R:excelente.

## Pontuação e mãos mistas

Recomendo o modo RNG como padrão, porque é o único em que cada decisão numa mão mista pode ser julgada sozinha. O modo leniente fica como opção para quem ainda está decorando o range.&#32;

**Modo RNG (padrão).** A cada mão o app mostra um número de 0 a 99. As ações ocupam faixas na ordem mais agressiva primeiro: em A5s com 3bet 50% e call 50%, 0 a 49 é 3bet e 50 a 99 é call. A resposta certa é a da faixa. Em mão pura o número não importa. É assim que jogadores randomizam na mesa (pelo relógio ou pelo naipe), então o treino transfere para o jogo.

**Modo leniente.** Sem número na tela. Cada resposta recebe uma de três notas, pela frequência f da ação escolhida:

| Nota | Regra | Exemplo (A5s: 3bet 50%, call 30%, fold 20%) |
| --- | --- | --- |
| Correta | f ≥ limiar (padrão 25%) | 3bet ou call |
| Imprecisa | 0 < f < limiar | fold |
| Erro | f = 0 | qualquer ação fora do range, ex.: 3bet com 72o |

Nesse modo, sempre escolher a mesma ação em mão mista não é punido mão a mão. Quem pega isso é o relatório (próxima seção), somando todas as decisões em mãos mistas do spot.

**Pontos.** Correta = 1, imprecisa = 0.5, erro = 0. O placar da sessão é a média. Sem dados de EV (expected value) não dá para dizer quanto cada erro custa em big blinds, e eu não inventaria um peso. Se no futuro os ranges vierem de um solver com EV por mão, a pontuação pode passar a ser "bb perdidos".

**Tempo.** Cada decisão grava o tempo de resposta. Não entra na nota, mas aparece no relatório e alimenta um modo cronometrado na fase 3.\
R: Revise isso

## Relatório de sessão e diagnóstico de vazamentos

O relatório responde "onde estou errando" comparando, nas mesmas mãos sorteadas, a frequência de cada ação que você escolheu com a que o range escolheria. Comparar com o range inteiro estaria errado, porque o modo difícil sorteia só mãos de borda.\
R: Ok, mas analise novamente. Não assuma que as perguntas que eu fiz sejam as melhores para a fase em que estou de aprendizado, critique e revise o relatório, ele é importante.\


Conteúdo, nesta ordem:

1. **Placar**: acertos, imprecisas, erros, % de pontos, tempo médio por decisão. Por spot quando a sessão tem vários.
2. **Vazamentos por ação**, em frase direta. Para cada ação: esperado = soma das frequências do range nas mãos sorteadas, observado = vezes que você escolheu. Exemplo: "No BB vs UTG você foldou 46% das mãos, o range foldaria 31% delas. Over-fold de 15 pontos, concentrado em suited connectors." Só aparece quando a diferença é maior que o ruído da amostra, para não acusar vazamento com 12 mãos.
3. **Matriz de confusão**: linhas = ação do range, colunas = a sua. Mostra se o erro típico é call no lugar de 3bet ou fold no lugar de call.
4. **Fidelidade de mix**: nas mãos mistas, quantas vezes você escolheu a ação mais agressiva vs quantas deveria. É a resposta para "não estou mixando corretamente?".
5. **Erros por família de mão**: pares, Ax suited, broadways suited, broadways offsuit, suited connectors, outras. Ajuda a ver padrão ("você erra Ax offsuit").
6. **Lista das mãos erradas**, cada uma com a grade do spot destacando a célula, para revisar.

Além do relatório da sessão, uma tela de **progresso** mostra a evolução do placar por spot ao longo das sessões e um mapa de calor de erros sobre a grade 13x13. Esse mapa é o que mais ajuda a memorizar, porque mostra onde a sua memória do range falha. R: UAAAL Adorei o mapa de calor

## Persistência de progresso

O progresso fica no localStorage do navegador, sem login e sem banco, com exportar/importar em arquivo JSON como backup e para passar de um aparelho para outro.

- **O que se grava**: cada decisão (spot, versão do range, mão, combo, RNG, ação escolhida, nota, tempo, data) e um resumo por sessão. Cada decisão ocupa menos de 100 bytes, então 50 mil decisões cabem com folga no limite de \~5 MB.
- **Versão de esquema** no topo do JSON salvo e uma função de migração por versão. Sem isso, a primeira mudança no formato apaga ou corrompe o histórico.
- **Ranges editados no app (fase 3)** também ficam no localStorage e entram no mesmo arquivo de exportação, junto com um botão "exportar como YAML" para você levar ao repositório.
- **Limites que você precisa aceitar**: o progresso é por aparelho e por navegador. Limpar dados do navegador apaga tudo. No iPhone, o Safari pode apagar o armazenamento de sites não usados por 7 dias, a não ser que o app esteja adicionado à tela inicial. Por isso o app instalável (PWA) e um lembrete de backup a cada N sessões.
- **Sincronizar entre aparelhos sem servidor** é possível com um Gist do GitHub e um token pessoal, mas coloca um segredo no navegador. Não recomendo antes de existir uma necessidade real.\
\
R: Fase 4 em diante vamos pensar em uma stack mais robusta com database. Não é foco por agora.

## Origem dos ranges e direitos de uso

Só entra no repositório público o range que você escreveu ou que tem licença que permite redistribuir. Todo o resto fica fora do git. Não sou advogado, e os termos mudam, então confira os termos de cada fonte antes de publicar algo dela.

| Fonte | Pode ir para o repositório público? | Como usar |
| --- | --- | --- |
| Ranges escritos por você, mesmo inspirados em material estudado | Sim | `data/spots/` com `source` descrevendo a inspiração. É o caminho recomendado. |
| Saída de solver que você mesmo rodou | Em geral sim, mas confira a licença do software | `data/spots/` |
| Site pago de soluções (GTO Wizard e similares), curso ou livro | Normalmente não: os termos costumam proibir redistribuição | Colar no app (fica só no navegador) ou em `data/private/`, que o git ignora |
| Charts gratuitos publicados na web | Depende da licença de cada um. Gratuito não significa livre para copiar | Tratar como privado até confirmar |

Detalhe técnico importante: se os ranges privados forem embutidos no build, eles vão junto para o GitHub Pages, que é público. Por isso o build publicado só lê `data/spots/`. Os privados entram de duas formas: no `npm run dev` local, ou colados/importados no app publicado, ficando no seu navegador.&#32;

Sobre a qualidade: para cash 6-max a 100bb, ranges de open e de defesa simplificados são amplamente conhecidos, e escrever os seus a partir do que você estuda já é parte do aprendizado. Isso resolve a questão de direitos e a de memorização ao mesmo tempo.\
R: não sei se entendi a proposta de ranges privados, mas não é o foco inicial. Para estes spots, você consegue já fazer uma busca e trazer já os ranges preenchidos, com fontes que são seguramente públicas?

## Estratégia de testes

O motor é onde um bug ensina a coisa errada sem você perceber, então é ali que os testes se concentram. A interface recebe poucos testes de fluxo.

| O que testar | Como | Exemplos de casos |
| --- | --- | --- |
| Parser da notação | Unitário (Vitest), tabela de entradas e saídas | `QQ+` vira AA, KK, QQ. `A2s+` vira 12 mãos. `KTo+` não inclui KK. `A5s:0.5` vira 50%. Texto inválido dá erro com a posição. |
| Grade e frequências | Unitário | Soma por mão ≤ 1, resto vai para o default, 1326 combos no total. |
| Borda e distância | Unitário com grades pequenas desenhadas à mão | O seu exemplo A5s/A6s dá A3s a A8s com N = 2. Range 100% fold não tem borda. Mão mista é distância 0. |
| Sorteio | Unitário com semente fixa e teste estatístico | Modo fácil em 100 mil sorteios dá pares perto de 5.9% (78/1326). Modo difícil nunca sai da distância N. |
| Pontuação e RNG | Unitário | RNG 49 em A5s 50/50 exige 3bet, RNG 50 exige call. Leniente aplica o limiar. |
| Relatório | Unitário com sessões fabricadas | Sessão que folda tudo mostra over-fold. Amostra pequena não acusa vazamento. |
| Arquivos YAML reais | Teste que valida todo `data/spots/` | Todo spot passa no esquema, id único, nenhuma mão acima de 100%. Roda no CI, então um range mal escrito nunca chega ao site. |
| Migração do storage | Unitário | Progresso salvo na versão 1 abre na versão 2 sem perda. |
| Fluxos na tela | Playwright, viewport de celular | Escolher spot, jogar 5 mãos, ver relatório. Recarregar a página mantém o progresso. |

O sorteio deve aceitar uma semente. Isso torna testes reproduzíveis e permite reproduzir um bug ("a sessão de ontem deu uma mão estranha").

## MVP e fases

O MVP é o menor app que você usaria todo dia: 3 spots, treino completo com os dois modos e relatório. Cada fase termina com algo que você usa no celular, não com código pela metade.

**Fase 0: fundação (1 sessão de Claude Code)**

- [ ] Repositório, Vite + TypeScript + Preact, Vitest, CLAUDE.md
- [ ] GitHub Actions: testes em todo push, deploy no Pages na `main`
- [ ] Critério: página "olá" publicada e aberta no seu celular

**Fase 1: motor (sem tela)**

- [ ] Parser da notação, grade 13x13, esquema do spot, validação dos YAML (R: O que acha de colocar isso na fase 0? Achei a fase 0 muito sem nada, tudo bem que é fundação, mas uma pequena conexão do front com aplicação é o mínimo que eu espero para validar que o deploy foi coerente)
- [ ] Borda e distância, sorteio fácil e difícil com semente
- [ ] Pontuação RNG e leniente, cálculo do relatório
- [ ] Os 3 spots do MVP escritos por você em `data/spots/`
- [ ] Critério: todos os testes da seção Testes passam

**Fase 2: MVP jogável**

- [ ] Tela inicial: escolher um, vários ou todos os spots, modo, N da borda, número de mãos ou livre
- [ ] Tela de treino: mesa simplificada com posições e ação anterior, suas cartas com naipe, RNG, botões grandes na parte de baixo da tela
- [ ] Feedback após a mão: nota, frequências da mão, grade do spot com a célula destacada
- [ ] Relatório de fim de sessão, progresso salvo com exportar/importar, app instalável (PWA) e offline
- [ ] Visualizador de range (só leitura) por spot
- [ ] Critério: uma semana de uso real seu antes da fase 3

**Fase 3: memorização e conforto**

- Lembrete de backup do progresso a cada N sessões
- Modo "meus erros" (repetição espaçada), modo cronometrado, mapa de calor de erros
- Editor visual de range (pintar a grade) e importar texto colado (R: isso pode ficar para fase 4)
- Range de referência separado do range de treino, se a pergunta 3 pedir
- Mais spots: vs 3bet, squeeze, SB vs BB

**Fase 4: 9-max e MTT**

- Posições de 9-max, spots por profundidade de stack e ante, push/fold
- Fora de escopo até decisão nova: ICM e pós-flop (R: Fora de escopo por enquanto, vamos rever)

A fase 1 vem antes da tela de propósito. Se a borda ou a pontuação estiverem erradas, é melhor descobrir num teste do que depois de 500 mãos treinadas.

## Como executar com Claude Code

Claude Code é uma boa escolha para este projeto, desde que cada sessão tenha um escopo pequeno, critério de pronto claro e testes que provem o resultado. O maior risco é pedir "faça o app" de uma vez e receber algo que parece certo mas pontua errado.

**1. Escreva o CLAUDE.md antes do primeiro código.** Ele é lido em toda sessão e evita repetir contexto. Conteúdo mínimo:

- Objetivo do app em 3 linhas e o público (você, iniciante, celular)
- As decisões deste documento: stack, formato do spot, regra da borda, regras de pontuação
- Glossário de poker (RFI, 3bet, combo, suited/offsuit, BB, UTG) e o idioma da interface (português)
- Regras de trabalho: motor em `src/core` sem dependência de tela; todo código do motor com teste; nunca editar `data/spots/` sem pedido; nunca ler `data/private/` no build
- Comandos: `npm run dev`, `npm test`, `npm run build`

**2. Uma sessão por item das fases.** Comece cada uma no modo de planejamento (Plan mode), leia o plano que ele propõe, corrija e só então deixe implementar. Exemplo de pedido para a fase 1:

```
Implemente em src/core o cálculo de borda e distância descrito no CLAUDE.md.
Entrada: grade 13x13 de frequências por ação. Saída: distância de cada célula.
Escreva primeiro os testes, incluindo: A5s dentro e A6s fora dá A3s a A8s
com N=2; mão mista é distância 0; range só de fold não tem borda.
Mostre os testes falhando, depois implemente até passarem. Não crie tela.
```

**3. Testes primeiro no motor.** Peça os testes antes do código e leia os casos de teste, mesmo sem ler o código. Os casos estão em linguagem de poker, então você consegue julgar se estão certos. Essa é a sua principal ferramenta de revisão.

**4. Um branch e um pull request por item.** O GitHub Actions roda os testes no PR, e o deploy só acontece no merge. Para a interface, abra o site publicado no celular antes de aprovar.

**5. Protótipo descartável opcional.** Antes da fase 2, vale gerar a tela de treino como um Artifact do Claude só para testar no celular o tamanho dos botões, a mesa e o feedback. É barato e evita refazer a interface.

**6. Ranges são seus, código é do Claude.** Escreva os 3 spots do MVP você mesmo (ou revise linha a linha). Se o Claude Code inventar um range "típico", ele pode parecer plausível e estar errado, e você vai memorizar o erro. R: estou pedindo o Claude apena no MVP para validar, mas concordo

Ordem sugerida de sessões: fase 0 (1), parser e esquema (1), borda e sorteio (1), pontuação e relatório (1), telas (2 ou 3), storage e PWA (1). Cerca de 7 a 8 sessões até o MVP, sem contar ajustes depois do seu uso real.

# Fases e sessões de Claude Code

Cada fase termina com algo que o usuário abre no celular. Cada item numerado é uma sessão de Claude Code: um branch, um pull request.
Regras de cada item estão em `decisoes.md`; não repita aqui.

Como conduzir cada sessão:

1. Abra o Claude Code na pasta do repositório e cole o pedido da sessão.
2. Peça o plano antes do código (Plan mode, `Shift+Tab`). Leia, corrija, aprove.
3. Leia os **nomes dos testes** que ele criou. Eles estão em linguagem de poker: confira se dizem o que você espera.
4. No fim, ele roda `npm test` e `npm run build`. Faça push, abra o PR, espere o Actions ficar verde, faça merge e abra o site no celular.

---

## Fase 0: fundação com uma fatia de ponta a ponta

Objetivo: provar que YAML → validação → build → GitHub Pages → celular funciona, mostrando um range de verdade.

**Sessão 0.1: projeto e deploy**

```
Leia CLAUDE.md e docs/. Crie o projeto: Vite + TypeScript + Preact, Vitest, Zod,
leitura de data/spots/*.yaml embutida no build. Configure o GitHub Actions para rodar
npm test e npm run build em todo push e publicar dist/ no GitHub Pages a partir da main.
Página inicial: lista os spots carregados (nome e id). Ainda sem parser de range.
```

Pronto quando: o site publicado lista os 3 spots no celular.

**Sessão 0.2: parser, validação e visualizador de range**

```
Implemente em src/domain o parser da notação de docs/formato-de-ranges.md, a montagem
da grade 13x13 com frequências por ação e todas as validações listadas lá. Testes
primeiro, em tests/domain, e um teste em tests/data que valida todos os YAML reais.
Na UI, uma tela por spot que desenha a grade 13x13 colorida por ação (célula mista
dividida pela proporção). Sem simplificação ainda.
```

Pronto quando:
- `A2s+` gera 12 mãos; `KTo+` não inclui KK; `A5s:0.5` vira 50%; `A10s` dá erro com a posição.
- Um YAML com soma 1.2 numa mão faz o Actions falhar e o site continua na versão anterior (teste isso de propósito uma vez).
- A grade do BB vs UTG aparece no celular, legível em 360px de largura.

---

## Fase 1: camada de domínio completa (sem telas novas)

**Sessão 1.1: simplificação e borda**

```
Implemente simplify e o cálculo de nível de borda conforme docs/decisoes.md seções 3 e 5,
com os limiares de data/config.yaml e override por spot. Testes primeiro, incluindo todos
os "resultados que o teste precisa provar" da seção 5 e o exemplo 4/16/80 da seção 3.
Mostre no visualizador um modo "níveis de borda" que pinta cada célula pelo nível.
```

Pronto quando: no visualizador, ligando "níveis de borda", você vê com os próprios olhos a faixa de borda dos 3 spots e ela faz sentido para você.

**Sessão 1.2: sorteio, pontuação e relatório**

```
Implemente em src/domain: sorteio fácil e difícil com semente (seção 5), pontuação (seção 4)
e o cálculo do relatório e da direção do erro (seção 6). Testes primeiro. Sem UI.
```

Pronto quando, nos testes:
- 100 mil sorteios no modo fácil dão pares perto de 5.9%.
- O modo difícil nunca sorteia célula acima do nível N.
- KQs no BB vs UTG (30% 3bet, 70% call): call = melhor, 3bet = aceita, fold = erro.
- Uma sessão fabricada que folda tudo aparece como "apertado".

---

## Fase 2: MVP jogável

**Sessão 2.1: tela de configuração e de treino**

```
Implemente as telas: (1) início: escolher um, vários ou todos os spots, modo fácil ou
difícil com N, número de mãos ou livre; (2) treino: posições, ação anterior com tamanhos,
as duas cartas com naipe, botões de ação grandes na metade de baixo; (3) feedback após
cada mão: ✓✓/✓/✗, frequências da mão, grade do spot com a célula destacada, botão próxima.
Toda regra vem de src/domain. Playwright: jogar 5 mãos em viewport 360x740.
```

**Sessão 2.2: relatório, progresso e armazenamento**

```
Implemente src/storage (schemaVersion, migrações, exportar/importar JSON,
navigator.storage.persist) e as telas de relatório de fim de sessão e de progresso com
mapa de calor de erros por spot, conforme docs/decisoes.md seção 6. Playwright: jogar,
recarregar a página, progresso continua lá; exportar e importar num navegador limpo.
```

Pronto quando: uma semana de uso real seu. Anote o que incomoda; isso define a fase 3.

---

## Fase 3: memorização

Escopo definido pelo feedback da primeira semana de uso (22/12/2026). Regras em `decisoes.md` seções 4, 5, 6 e 10.

**Sessão 3.1: borda por família e nomes**

```
Troque a vizinhança da borda pela vizinhança de família (seção 5), erro marginal no
nível 1 e grosseiro do 2 em diante (D12), e os termos tight/loose/passive/aggressive
(seção 6). Testes primeiro, com os exemplos da seção 5.
```

Pronto quando: no visualizador, "níveis de borda" do open do SB mostra T6s e T8o no nível 2.

**Sessão 3.2: tela de treino**

```
Implemente a seção 10: layout fixo, painel do range, nota nos botões, avançar sozinho
com pausa, voltar, modo prova, última configuração e as cores novas.
Playwright em 360x740.
```

Pronto quando: uma sessão inteira no celular sem a tela trocar entre mesa e range.

**Sessão 3.3: progresso**

```
Implemente na seção 6: tendência em taxa (relatório e progresso), período de 7/30 dias
ou tudo, mapa de erros por direção e "Treinar estas mãos". Testes primeiro no domínio.
```

Pronto quando: depois de uma sessão, o app diz se você está tight ou loose em cada spot.

Depois, conforme o uso:

- Relatório de mistura.
- Repetição espaçada de verdade.
- Mais spots: vs 3bet, SB vs BB, squeeze (precisam de ranges que o usuário confie).
- Range de referência separado, se fizer falta.

---

## Redesign: Estudo, Desafio e Evolução

Aprovado em 24/12/2026. Regras em `decisoes.md`; telas, pedido completo de cada sessão e "pronto quando" em `planos/redesign/redesign.md`, seção 9.
Cada sessão parte da branch da anterior; a R1 parte de `fase-3.3-progresso`. Nada entra na `main` sem o ok do usuário, porque a `main` publica o app.

- **Sessão R1: regras, sem mudar tela.** Domínio e armazenamento.
- **Sessão R2: base visual, navegação, início e ajustes.**
- **Sessão R3: treino nos dois modos.**
- **Sessão R4: evolução e resultado.**
- **Sessão R5: spots e limpeza.**

A R6 (pintar a linha) é opcional: o usuário decide depois de usar o resto.

---

## Jornada

Aprovada em 30/12/2026. Regras em `decisoes.md`, seções 5, 6 e 12. Cada pacote parte da branch do anterior, e nada entra na `main` sem o ok do usuário.

- **`jornada-1-treino`**: cartas que seguem a ação, puxador do range, ordem única de spots.
- **`jornada-2-dados`**: estudo e desafio contam, última sessão contra a média, mapa de erros novo, banco no aparelho, apagar tudo.
- **`jornada-3-reforco`**: leaks agrupados e um pouco de tudo.
- **`jornada-4-jornada`**: Início novo, passos, fichas, trilha em Spots, treino livre.
- **`jornada-5-bichos`**: oito bichos, frequência de raise, quem já apareceu. Na mesma branch, as correções do primeiro teste no celular: Treino livre na mesa, fichas no raise e no call, parar e continuar um passo, menos texto.

---

## Fase 4: além do MVP

- Editor visual de range (pintar a grade) e importar texto colado no app.
- Banco de dados e sincronização entre aparelhos.
- 9-max e MTT (stack, ante, push/fold).
- Fora de escopo até nova decisão: ICM e pós-flop.

# Treino de ranges pré-flop

App pessoal e estático para treinar decisões pré-flop de Texas Hold'em por spot.
Usuário: jogador amador iniciante de cash 6-max (GGPoker), usa no celular Android.
O usuário não programa: ele revisa o comportamento pelos testes (escritos em linguagem de poker) e pelo site publicado, não pelo código.

Documentos de referência (leia antes de mudar comportamento):
- `docs/decisoes.md`: decisões fechadas e o porquê. Fonte de verdade das regras.
- `docs/formato-de-ranges.md`: formato dos arquivos de spot e da notação de ranges.
- `docs/fases.md`: escopo de cada fase, critérios de pronto e o pedido de cada sessão.

## Stack

- TypeScript + Vite, interface em Preact. Sem backend, sem login.
- Dados: `data/spots/*.yaml`, um spot por arquivo, embutidos no bundle no build.
- Validação de dados com Zod. Testes com Vitest; fluxos de tela com Playwright em viewport de celular.
- Progresso em `localStorage`, com exportar/importar JSON. Chamar `navigator.storage.persist()` na primeira abertura.
- Deploy: GitHub Actions roda `npm test` e `npm run build` em todo push; publica `dist/` no GitHub Pages só a partir da `main`.
- Sem PWA/service worker (decisão do usuário).

## Estrutura

```
data/spots/        um YAML por spot (público)
data/config.yaml   limiares globais (simplificação, modo difícil, tempo)
src/domain/        camada de domínio: TypeScript puro, sem DOM, sem Preact, sem localStorage
src/storage/       progresso, versão de esquema, migrações, exportar/importar
src/ui/            telas e componentes Preact
tests/domain/      testes unitários da camada de domínio
tests/data/        valida todos os YAML reais
tests/e2e/         Playwright
```

## Regras de trabalho

1. Toda regra de poker, sorteio, pontuação e relatório mora em `src/domain/`. A UI só chama funções do domínio e mostra o resultado.
2. Nada em `src/domain/` importa de `src/ui/` ou `src/storage/`, nem acessa `window`, `document` ou `localStorage`.
3. Teste antes do código em `src/domain/`. Nomes de teste em português e em linguagem de poker, por exemplo: `"A5s call e A6s fold: modo difícil N=2 sorteia de A4s a A7s"`.
4. Toda aleatoriedade recebe uma semente (`seed`) para testes reproduzíveis.
5. Não edite `data/spots/*.yaml` sem pedido explícito. Ranges são conteúdo do usuário.
6. Não invente ranges. Se um teste precisar de um range, crie uma grade pequena dentro do próprio teste.
7. Mudou o formato salvo no `localStorage`? Suba `schemaVersion` e escreva a migração com teste.
8. Interface em português do Brasil. Termos de poker ficam em inglês (fold, call, 3bet, RFI, suited, offsuit).
9. Mobile first: botões de ação com pelo menos 48px de altura, na metade de baixo da tela. Testar em 360px de largura.
10. Ao terminar uma tarefa, rode `npm test` e `npm run build` e informe o resultado.

## Glossário

- **Spot**: uma decisão com contexto fixo (formato, stack, posição do herói, ação anterior com tamanhos, ações disponíveis).
- **Classe de mão**: uma das 169 (AA, AKs, AKo...). O app trabalha por classe, não por combo.
- **Combo**: cartas específicas (A♠5♠). Par = 6 combos, suited = 4, offsuit = 12; total 1326.
- **Grade 13x13**: linha i, coluna j, ranks A..2. i<j suited (acima da diagonal), i>j offsuit, i=j par.
- **Frequência**: fração de 0 a 1 de uma ação numa classe de mão.
- **Range simplificado**: range após aplicar `simplify` (ver `docs/decisoes.md`). É o que o app treina e mostra.
- **Célula mista**: célula simplificada com mais de uma ação com frequência > 0.
- **Perfil da célula**: (ação dominante, é mista?).
- **Nível de borda**: 1 para células vizinhas de uma mudança de perfil; cresce 1 por passo de distância. Ver `docs/decisoes.md`.
- **RFI**: raise first in, o open quando todos antes foldaram.

## Comandos

- `npm run dev`: servidor local com recarga.
- `npm test`: Vitest (domínio + validação dos dados).
- `npm run test:e2e`: Playwright.
- `npm run build`: gera `dist/`. Falha se algum YAML for inválido.

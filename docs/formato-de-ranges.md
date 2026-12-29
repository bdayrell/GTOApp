# Formato de spots e ranges

Guia para escrever, revisar e importar spots, à mão ou com ajuda de uma IA.
As regras de como o app usa esses dados estão em `decisoes.md`.

## Um spot = um arquivo

Caminho: `data/spots/<id>.yaml`. O nome do arquivo é igual ao `id`.

```yaml
id: bb-vs-utg-2.5x-100bb        # único; inclui posições, tamanho e stack
name: BB vs open do UTG          # nome que aparece no app
format: cash-6max                # cash-6max (futuro: cash-9max, mtt)
stackBB: 100
ante: 0
hero: BB                         # UTG, HJ, CO, BTN, SB, BB
history:                         # ação antes do herói; quem não aparece foldou
  - { pos: UTG, action: raise, sizeBB: 2.5 }
actions:                         # botões, na ordem em que aparecem
  - { id: fold }
  - { id: call }
  - { id: raise, sizeBB: 11, label: "3bet 11bb" }
default: fold                    # ação de toda mão não listada
range:                           # um texto por ação (exceto a default)
  raise: "QQ+, AKs, AKo, A5s:0.5"
  call: "JJ-22, AQs-A6s, A5s:0.5, A4s-A2s"
source: "Exemplo gerado pelo Claude para validar o app. Substituir."
version: 1                       # some 1 a cada mudança no range
tags: [defesa-bb, vs-open]
# simplify: { minFreq: 0.15, maxFreq: 0.85 }   # opcional, sobrescreve data/config.yaml
```

Spot de open (RFI): `history: []` e as ações `fold` e `raise` com o tamanho do open.

Spot contra 3bet: `history` com o seu raise e o 3bet, e o campo `reach` com o `id` do seu open:

```yaml
hero: UTG
history:
  - { pos: UTG, action: raise, sizeBB: 2.5 }
  - { pos: BTN, action: raise, sizeBB: 8.5 }
reach: utg-rfi-2.5x-100bb   # só chegam aqui as mãos que você aumentou nesse spot
```

## Notação de ranges

Itens separados por vírgula. Espaços são ignorados.

| Escrita | Significa |
| --- | --- |
| `AA`, `77` | um par |
| `QQ+` | QQ, KK, AA |
| `99-55` | 99, 88, 77, 66, 55 |
| `AKs`, `T9s` | uma mão suited |
| `AKo`, `KQo` | uma mão offsuit |
| `AK` | AKs e AKo |
| `A2s+` | A2s até AKs (sobe o kicker até abaixo da carta alta) |
| `KTo+` | KTo, KJo, KQo (não inclui pares) |
| `AQs-A6s` | AQs, AJs, ATs, A9s, A8s, A7s, A6s |
| `A5s:0.5` | A5s com 50% nessa ação |
| `K4s-K2s:0.5` | cada mão do intervalo com 50% nessa ação |

Ranks: `A K Q J T 9 8 7 6 5 4 3 2`. Use `T` para o dez, nunca `10`.

## Regras que o validador aplica

O build e os testes falham, com mensagem dizendo arquivo e mão, quando:

- a soma das frequências de uma mão entre todas as ações passa de 1 (ex.: `A5s` em `raise` 0.6 e em `call` 0.6);
- a mesma mão aparece duas vezes na mesma ação;
- a notação é inválida (`A10s`, `AKx`, `QQ-`);
- uma ação de `range` não existe em `actions`, ou `default` não existe em `actions`;
- o `id` não bate com o nome do arquivo ou se repete;
- `reach` aponta para um spot que não existe, de outra posição ou sem raise;
- frequência fora de 0 a 1.

O que sobra de uma mão (1 − soma) vai para `default`.

## Importar de outras fontes

Ferramentas como Flopzilla, GTO+, PioSOLVER e vários sites exportam ou mostram ranges nessa mesma notação. Nesse caso, é só colar o texto na ação certa.

Quando a fonte é uma imagem de grade (o caso mais comum em sites gratuitos), peça a uma IA para transcrever. Modelo de pedido:

```
Transcreva esta grade de range pré-flop para o formato de spot descrito em
docs/formato-de-ranges.md. Contexto do spot: <ex.: BB vs open 2.5x do UTG, 100bb, 6-max>.
Ações: <ex.: fold, call, 3bet para 11bb>. Cores da imagem: <ex.: vermelho = 3bet, verde = call>.
Regras:
- Use intervalos compactos (A2s+, 99-55) sempre que possível.
- Para células com duas cores, estime a frequência pela proporção visível e use :0.xx.
- Não complete mãos que não aparecem: o que não está na grade é fold.
- No fim, liste as células em que você teve dúvida.
Fonte: <URL ou nome do material>, para o campo source.
```

Depois de colar o resultado:

1. Rode `npm test` (ou faça push e veja o Actions). O validador pega erros de formato e somas.
2. Abra o spot no app (menu Spots) e compare com a imagem original, célula a célula. A IA erra transcrição de imagem com frequência; esta conferência é obrigatória.
3. Suba `version` se o spot já existia.

## Direitos de uso

Gratuito não significa livre para copiar. Ao trazer um range de um site, registre a fonte em `source` (fica no arquivo, não aparece na tela do spot) e prefira adaptar ao seu jogo. Ranges que dizem explicitamente que não podem ser redistribuídos não devem ir para um repositório público.

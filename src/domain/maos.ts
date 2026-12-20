/** Classes de mão (AA, AKs, AKo...), a grade 13x13 e os combos de cada classe. */

export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const
export const NAIPES = ['s', 'h', 'd', 'c'] as const

export type Rank = (typeof RANKS)[number]
export type Naipe = (typeof NAIPES)[number]
/** Uma carta: rank + naipe, como "As" ou "Td". */
export type Carta = `${Rank}${Naipe}`
/** Uma das 169 classes: "AA", "AKs", "AKo". */
export type Mao = string

export const TAMANHO = RANKS.length

/** Linha i, coluna j: acima da diagonal é suited, abaixo é offsuit, na diagonal é par. */
export function maoNaCelula(linha: number, coluna: number): Mao {
  const a = RANKS[linha]!
  const b = RANKS[coluna]!
  if (linha === coluna) return a + b
  return linha < coluna ? `${a}${b}s` : `${b}${a}o`
}

export function celulaDaMao(mao: Mao): { linha: number; coluna: number } {
  const alta = RANKS.indexOf(mao[0] as Rank)
  const baixa = RANKS.indexOf(mao[1] as Rank)
  return mao[2] === 'o' ? { linha: baixa, coluna: alta } : { linha: alta, coluna: baixa }
}

/** As 169 classes, na ordem da grade (linha por linha). */
export const TODAS_AS_MAOS: readonly Mao[] = RANKS.flatMap((_, i) => RANKS.map((_, j) => maoNaCelula(i, j)))

export function numeroDeCombos(mao: Mao): number {
  if (mao.length === 2) return 6
  return mao[2] === 's' ? 4 : 12
}

/** Todos os pares de cartas de uma classe, com a carta alta primeiro. */
export function combosDaMao(mao: Mao): [Carta, Carta][] {
  const a = mao[0] as Rank
  const b = mao[1] as Rank
  const combos: [Carta, Carta][] = []
  NAIPES.forEach((n1, i) =>
    NAIPES.forEach((n2, j) => {
      const serve = mao.length === 2 ? i < j : mao[2] === 's' ? i === j : i !== j
      if (serve) combos.push([`${a}${n1}`, `${b}${n2}`])
    }),
  )
  return combos
}

import { RANKS, TODAS_AS_MAOS, type Mao, type Rank } from './maos.ts'

type Tipo = 'suited' | 'offsuit'
/** Nome da família como aparece na frase do leak: "Você folda broadways offsuit demais". */
export type Familia =
  | 'pares altos'
  | 'pares médios'
  | 'pares baixos'
  | `${'Ax' | 'Kx' | 'broadways' | 'Qx e Jx'} ${Tipo}`
  | 'conectores suited'
  | 'suited baixas'
  | 'offsuit baixas'

const [J, SETE, DEZ] = [RANKS.indexOf('J'), RANKS.indexOf('7'), RANKS.indexOf('T')]

/** Seção 6 de docs/decisoes.md, "Leaks". Cada mão está em uma família só. */
export function familiaDaMao(mao: Mao): Familia {
  const alta = RANKS.indexOf(mao[0] as Rank)
  const baixa = RANKS.indexOf(mao[1] as Rank)
  if (alta === baixa) return alta <= J ? 'pares altos' : alta <= SETE ? 'pares médios' : 'pares baixos'

  const tipo: Tipo = mao[2] === 's' ? 'suited' : 'offsuit'
  if (mao[0] === 'A') return `Ax ${tipo}`
  if (baixa <= DEZ) return `broadways ${tipo}`
  if (mao[0] === 'K') return `Kx ${tipo}`
  // Vizinhas (98s) ou com um buraco (97s).
  if (tipo === 'suited' && baixa - alta <= 2) return 'conectores suited'
  if (alta <= J) return `Qx e Jx ${tipo}`
  return `${tipo} baixas`
}

/** As mãos da família, na ordem da grade. */
export const maosDaFamilia = (familia: Familia): Mao[] => TODAS_AS_MAOS.filter((m) => familiaDaMao(m) === familia)

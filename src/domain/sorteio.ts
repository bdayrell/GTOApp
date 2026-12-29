import { maosAteNivel, temBorda } from './borda.ts'
import { TODAS_AS_MAOS, combosDaMao, type Carta, type Mao } from './maos.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/** Devolve um número de 0 (incluso) a 1 (excluso). */
export type Sorteador = () => number

export type ModoDeSorteio =
  | { tipo: 'facil' }
  | { tipo: 'dificil'; n: number }
  /** "Treinar estas mãos": só as mãos da lista, com peso igual. */
  | { tipo: 'maos'; maos: Mao[] }

export interface MaoSorteada {
  /** id do spot */
  spot: string
  mao: Mao
  cartas: [Carta, Carta]
}

/** Gerador mulberry32: a mesma semente dá sempre a mesma sequência. */
export function criarSorteador(semente: number): Sorteador {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const umDe = <T>(lista: readonly T[], aleatorio: Sorteador): T => lista[Math.floor(aleatorio() * lista.length)]!

/** Os 1326 combos do baralho: sortear um deles dá a cada classe o peso certo. */
const BARALHO = TODAS_AS_MAOS.flatMap((mao) => combosDaMao(mao).map((cartas) => ({ mao, cartas })))

/** Spots em que o modo difícil não funciona (range todo igual). */
export const spotsSemBorda = (spots: SpotDeTreino[]): SpotDeTreino[] => spots.filter((s) => !temBorda(s.niveis))

/** Como o baralho, mas cada combo pesa o quanto você chega com aquela mão. */
function sortearDoQueChega(chegada: Record<Mao, number>, aleatorio: Sorteador) {
  let resta = aleatorio() * BARALHO.reduce((soma, c) => soma + chegada[c.mao]!, 0)
  return BARALHO.find((c) => (resta -= chegada[c.mao]!) < 0) ?? BARALHO.findLast((c) => chegada[c.mao]! > 0)!
}

export function sortearMao(spots: SpotDeTreino[], modo: ModoDeSorteio, aleatorio: Sorteador): MaoSorteada {
  const spot = umDe(spots, aleatorio)
  if (modo.tipo === 'facil') return { spot: spot.id, ...(spot.chegada ? sortearDoQueChega(spot.chegada, aleatorio) : umDe(BARALHO, aleatorio)) }
  if (modo.tipo === 'maos') {
    const mao = umDe(modo.maos, aleatorio)
    return { spot: spot.id, mao, cartas: umDe(combosDaMao(mao), aleatorio) }
  }

  const faixa = maosAteNivel(spot.niveis, modo.n)
  if (faixa.length === 0) throw new Error(`${spot.name} não tem borda para o modo difícil`)
  const mao = umDe(faixa, aleatorio)
  return { spot: spot.id, mao, cartas: umDe(combosDaMao(mao), aleatorio) }
}

import type { Mao } from './maos.ts'
import { ACOES, FOLGA, type Frequencias, type Grade, type IdAcao, type Limiares } from './spot.ts'

/** Ação de maior frequência. No empate, a mais agressiva (decisões, C1). */
export function acaoDominante(f: Frequencias): IdAcao {
  let melhor: IdAcao = 'fold'
  for (const id of ACOES) {
    if ((f[id] ?? 0) >= (f[melhor] ?? 0) - FOLGA) melhor = id
  }
  return melhor
}

/** Mista = mais de uma ação com frequência > 0. */
export function ehMista(f: Frequencias): boolean {
  return Object.values(f).filter((v) => v > 0).length > 1
}

/** Regra da seção 3 de docs/decisoes.md, para uma célula. */
export function simplificar(f: Frequencias, { minFreq, maxFreq }: Limiares): Frequencias {
  const dominante = acaoDominante(f)
  const r: Frequencias = { ...f }
  const outras = (Object.keys(r) as IdAcao[]).filter((id) => id !== dominante)

  for (const id of outras) {
    if (r[id]! < minFreq - FOLGA) {
      r[dominante]! += r[id]!
      r[id] = 0
    }
  }
  if (r[dominante]! >= maxFreq - FOLGA) {
    r[dominante] = 1
    for (const id of outras) r[id] = 0
  }
  return r
}

export function simplificarGrade(grade: Grade, limiares: Limiares): Grade {
  return Object.fromEntries(
    Object.entries(grade).map(([mao, f]): [Mao, Frequencias] => [mao, simplificar(f, limiares)]),
  )
}

export function limiaresDoSpot(spot: { simplify?: Partial<Limiares> | undefined }, globais: Limiares): Limiares {
  return { ...globais, ...spot.simplify }
}

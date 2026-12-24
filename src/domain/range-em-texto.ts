import { RANKS, TODAS_AS_MAOS, numeroDeCombos, type Mao } from './maos.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'
import { FOLGA, type Grade, type IdAcao } from './spot.ts'

/** Parcela dos 1326 combos que o range joga (tudo o que não é fold). */
export function larguraDoRange(spot: Pick<SpotDeTreino, 'simples'>): number {
  let joga = 0
  let total = 0
  for (const mao of TODAS_AS_MAOS) {
    const combos = numeroDeCombos(mao)
    joga += combos * (1 - (spot.simples[mao]!.fold ?? 0))
    total += combos
  }
  return joga / total
}

/** Uma linha por sequência que a notação sabe juntar: os pares, as Ax suited, as Kx suited... da maior para a menor. */
const SEQUENCIAS: Mao[][] = [
  RANKS.map((r) => r + r),
  ...['s', 'o'].flatMap((tipo) => RANKS.map((alta, i) => RANKS.slice(i + 1).map((baixa) => alta + baixa + tipo))),
]

/** O range de uma ação na notação de docs/formato-de-ranges.md: "QQ+, AQs-A6s, KQs (30%)". */
export function rangeEmTexto(grade: Grade, acao: IdAcao): string {
  const frequencia = (mao: Mao | undefined) => (mao ? (grade[mao]![acao] ?? 0) : 0)
  const partes: string[] = []
  for (const maos of SEQUENCIAS) {
    for (let de = 0; de < maos.length; de++) {
      const f = frequencia(maos[de])
      if (f <= FOLGA) continue
      let ate = de
      while (Math.abs(frequencia(maos[ate + 1]) - f) <= FOLGA) ate++
      const nome = ate === de ? maos[de] : de === 0 ? `${maos[ate]}+` : `${maos[de]}-${maos[ate]}`
      partes.push(f >= 1 - FOLGA ? nome! : `${nome} (${Math.round(f * 100)}%)`)
      de = ate
    }
  }
  return partes.join(', ')
}

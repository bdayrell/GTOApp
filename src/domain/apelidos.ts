import type { Spot } from './spot.ts'

type Contexto = Pick<Spot, 'id' | 'hero' | 'history'>

/** Nome curto de cada spot, para caber num gráfico: a posição e, se ela se repete, contra quem. */
export function apelidosDosSpots(spots: Contexto[]): Map<string, string> {
  const repete = (s: Contexto) => spots.filter((x) => x.hero === s.hero).length > 1
  const contra = (s: Contexto) => s.history.findLast((h) => h.action === 'raise' && h.pos !== s.hero)?.pos
  return new Map(
    spots.map((s) => [s.id, !repete(s) ? s.hero : contra(s) ? `${s.hero} vs ${contra(s)}` : `${s.hero} open`]),
  )
}

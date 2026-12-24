import { TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { fundoDaMao } from './Grade.tsx'

export function MiniGrade({ cor }: { cor: (mao: Mao) => string }) {
  return (
    <span class="mini" aria-hidden="true">
      {TODAS_AS_MAOS.map((m) => (
        <i key={m} style={{ background: cor(m) }} />
      ))}
    </span>
  )
}

/** Ícone do spot: o próprio range, com a posição escrita. Spot novo ganha o seu sem trabalho extra. */
export function IconeDoSpot({ spot }: { spot: SpotDeTreino }) {
  return (
    <span class="icone-spot" aria-hidden="true">
      <MiniGrade cor={(m) => fundoDaMao(spot.simples[m]!)} />
      <em>{spot.hero}</em>
    </span>
  )
}

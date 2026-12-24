import { linhaDaMao } from '../../domain/linha-da-mao.ts'
import type { Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { textoDasFrequencias } from './Frequencias.tsx'
import { fundoDaMao } from './Grade.tsx'

/** Onde a mão está no range: a mesma carta alta com os kickers vizinhos, ou os pares vizinhos. */
export function LinhaDaMao({ spot, mao }: { spot: SpotDeTreino; mao: Mao }) {
  return (
    <div class="vizinhas" role="img" aria-label={`${mao}: ${textoDasFrequencias(spot, spot.simples[mao]!)}`}>
      {linhaDaMao(mao).map((m) => (
        <span key={m} data-mao={m} class={m === mao ? 'eu' : ''} style={{ background: fundoDaMao(spot.simples[m]!) }}>
          {m}
        </span>
      ))}
    </div>
  )
}

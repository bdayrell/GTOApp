import { linhaDaMao } from '../../domain/linha-da-mao.ts'
import type { Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { textoDasFrequencias } from './Frequencias.tsx'
import { pintura } from './Grade.tsx'

interface Props {
  spot: SpotDeTreino
  mao: Mao
  /** Outras mãos em volta, quando a linha não é a dos kickers. */
  maos?: Mao[]
}

/** Onde a mão está no range: a mesma carta alta com os kickers vizinhos, ou os pares vizinhos. */
export function LinhaDaMao({ spot, mao, maos = linhaDaMao(mao) }: Props) {
  return (
    <div class="vizinhas" role="img" aria-label={`${mao}: ${textoDasFrequencias(spot, spot.simples[mao]!)}`}>
      {maos.map((m) => (
        <span key={m} data-mao={m} class={`${pintura(spot, m).classe} ${m === mao ? 'eu' : ''}`} style={{ background: pintura(spot, m).fundo }}>
          {m}
        </span>
      ))}
    </div>
  )
}

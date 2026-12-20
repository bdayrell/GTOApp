import { useState } from 'preact/hooks'
import type { Mao } from '../../domain/maos.ts'
import type { Spot } from '../../domain/spot.ts'
import { Legenda, textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { Grade, fundoDaMao } from '../componentes/Grade.tsx'
import { Topo } from '../componentes/Topo.tsx'

export function VerSpot({ spot }: { spot: Spot }) {
  const [mao, setMao] = useState<Mao | null>(null)
  return (
    <main>
      <Topo titulo={spot.name} />
      <Legenda spot={spot} />
      <Grade
        rotulo={`Range: ${spot.name}`}
        destaque={mao}
        aoTocar={setMao}
        celula={(m) => ({ fundo: fundoDaMao(spot.grade[m]!), descricao: textoDasFrequencias(spot, spot.grade[m]!) })}
      />
      <p class="detalhe" aria-live="polite">
        {mao ? (
          <>
            <strong>{mao}</strong> {textoDasFrequencias(spot, spot.grade[mao]!)}
          </>
        ) : (
          'Toque numa mão para ver as frequências.'
        )}
      </p>
      <p class="fonte">
        Fonte: {spot.source} (versão {spot.version})
      </p>
    </main>
  )
}

import { spotPorId } from './dados.ts'
import { useRota } from './rota.ts'
import { Inicio } from './telas/Inicio.tsx'
import { VerSpot } from './telas/VerSpot.tsx'

export function App() {
  const [tela, id] = useRota()
  const spot = id ? spotPorId.get(id) : undefined
  if (tela === 'spot' && spot) return <VerSpot key={spot.id} spot={spot} />
  return <Inicio />
}

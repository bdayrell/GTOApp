import { nomeDaAcao, rotuloDaAcao, type Frequencias, type IdAcao, type Spot } from '../../domain/spot.ts'

const pct = (n: number) => `${Math.round(n * 100)}%`

/** "3bet 30%, call 70%", só com as ações que a mão usa, da mais frequente para a menos. */
export function textoDasFrequencias(spot: Spot, f: Frequencias): string {
  return (Object.entries(f) as [IdAcao, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id, v]) => `${nomeDaAcao(spot, id)} ${pct(v)}`)
    .join(', ')
}

export function Legenda({ spot }: { spot: Spot }) {
  return (
    <ul class="legenda">
      {[...spot.actions].reverse().map((a) => (
        <li key={a.id}>
          <i style={{ background: `var(--${a.id})` }} />
          {rotuloDaAcao(spot, a.id)}
        </li>
      ))}
      {spot.reach && (
        <li>
          <i style={{ background: 'var(--fora)', boxShadow: 'inset 0 0 0 1px var(--suave)' }} />
          Você não abre
        </li>
      )}
    </ul>
  )
}

import type { ComponentChildren } from 'preact'
import { acaoAnterior, lugaresDaMesa, type Lugar } from '../../domain/mesa.ts'
import type { Spot } from '../../domain/spot.ts'

const DESCRICAO: Record<Lugar['situacao'], string> = {
  heroi: 'você',
  foldou: 'fold',
  aguarda: 'vai agir',
  raise: 'raise',
  call: 'call',
}

/** Mesa vista de cima, com o herói embaixo e os próximos a agir no sentido horário. */
export function Mesa({ spot, children }: { spot: Spot; children: ComponentChildren }) {
  return (
    <section class="mesa" aria-label={`Mesa: você está no ${spot.hero}`}>
      {lugaresDaMesa(spot).map((l, i) => (
        <div key={l.pos} class={`lugar lugar-${i} ${l.situacao}`}>
          <b>{l.pos}</b>
          <small>{DESCRICAO[l.situacao]}</small>
          {l.apostaBB > 0 && <span class="aposta">{l.apostaBB}bb</span>}
        </div>
      ))}
      <div class="centro">
        <p>{acaoAnterior(spot)}</p>
        {children}
      </div>
    </section>
  )
}

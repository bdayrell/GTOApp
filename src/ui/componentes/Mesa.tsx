import type { ComponentChildren } from 'preact'
import { acaoAnterior, lugaresDaMesa, type Lugar } from '../../domain/mesa.ts'
import { POSICOES, type Spot } from '../../domain/spot.ts'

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

/** Mesa em uma linha, para caber junto com o painel do range. Lugares na ordem de ação, de UTG a BB. */
export function MesaCompacta({ spot, children }: { spot: Spot; children: ComponentChildren }) {
  const lugares = [...lugaresDaMesa(spot)].sort((a, b) => POSICOES.indexOf(a.pos) - POSICOES.indexOf(b.pos))
  return (
    <section class="mesa-compacta" aria-label={`Mesa: você está no ${spot.hero}`}>
      <ol class="lugares">
        {lugares.map((l) => (
          <li key={l.pos} class={`lugar-c ${l.situacao}`}>
            <b>{l.pos}</b>
            <small>{l.situacao !== 'heroi' && l.situacao !== 'foldou' && l.apostaBB > 0 ? `${l.apostaBB}bb` : DESCRICAO[l.situacao]}</small>
          </li>
        ))}
      </ol>
      <div class="contexto">
        <p>{acaoAnterior(spot)}</p>
        {children}
      </div>
    </section>
  )
}

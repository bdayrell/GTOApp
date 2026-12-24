import { IconeDoSpot } from '../componentes/MiniGrade.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { spots } from '../dados.ts'

export function Spots() {
  return (
    <main>
      <Topo titulo="Spots" />
      <ul class="lista-spots">
        {spots.map((s) => (
          <li key={s.id}>
            <a class="item-spot" href={`#/spot/${s.id}`}>
              <IconeDoSpot spot={s} />
              <span>
                <b>{s.name}</b>
                <small>
                  {s.stackBB}bb{s.tags.includes('exemplo') && ', range de exemplo'}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}

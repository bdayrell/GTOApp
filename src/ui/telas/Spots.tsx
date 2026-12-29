import { desafiosRecentes } from '../../domain/inicio.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { larguraDoRange } from '../../domain/range-em-texto.ts'
import { gruposDeSpots } from '../../domain/selecao.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { DetalheDoSpot } from '../componentes/DetalheDoSpot.tsx'
import { IconeDoSpot } from '../componentes/MiniGrade.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { spots } from '../dados.ts'
import { plural, porcento } from '../formato.ts'
import { useLargo } from '../useLargo.ts'

const GRUPOS = gruposDeSpots(spots)

interface Props {
  sessoes: SessaoSalva[]
  /** O spot do endereço; ausente = só a lista. */
  aberto?: SpotDeTreino | undefined
  aoEstudar: (spot: SpotDeTreino) => void
}

/** No celular, a lista e o spot são duas telas. No desktop ficam lado a lado, e a lista já abre no primeiro. */
export function Spots({ sessoes, aberto, aoEstudar }: Props) {
  const largo = useLargo()
  const spot = aberto ?? (largo ? GRUPOS[0]!.spots[0] : undefined)
  const detalhe = spot && <DetalheDoSpot key={spot.id} spot={spot} sessoes={sessoes} aoEstudar={() => aoEstudar(spot)} />
  if (detalhe && !largo) {
    return (
      <main>
        <Topo titulo={spot.name} voltar="#/spots" />
        {detalhe}
      </main>
    )
  }
  return (
    <main class="spots">
      <Topo titulo="Spots" />
      <div class="lado-a-lado">
        <div>
          {GRUPOS.map((g) => (
            <section key={g.nome}>
              {g.nome && <h2>{g.nome}</h2>}
              <ul class="lista-spots">
                {g.spots.map((s) => (
                  <Item key={s.id} spot={s} sessoes={sessoes} aberto={s === spot} />
                ))}
              </ul>
            </section>
          ))}
        </div>
        {detalhe}
      </div>
    </main>
  )
}

function Item({ spot, sessoes, aberto }: { spot: SpotDeTreino; sessoes: SessaoSalva[]; aberto: boolean }) {
  const recentes = desafiosRecentes(sessoes, spot, Date.now())
  return (
    <li>
      <a class="item-spot" href={`#/spot/${spot.id}`} aria-current={aberto ? 'true' : undefined}>
        <IconeDoSpot spot={spot} />
        <span>
          <b>{spot.name}</b>
          <small>Joga {porcento(larguraDoRange(spot))} das mãos{spot.chegada && ' que abriu'}</small>
          <small>{recentes ? `${plural(recentes.desafios, 'desafio', 'desafios')} em 30 dias` : 'Sem desafio em 30 dias'}</small>
        </span>
        {recentes && (
          <strong>
            {porcento(recentes.acerto)}
            <span class="so-voz"> de acerto</span>
          </strong>
        )}
      </a>
    </li>
  )
}

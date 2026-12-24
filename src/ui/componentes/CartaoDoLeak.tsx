import { fraseDoLeak, type Leak } from '../../domain/leaks.ts'
import { linhaDaFamilia } from '../../domain/linha-da-mao.ts'
import { spotPorId } from '../dados.ts'
import { porcento } from '../formato.ts'
import { IconeCaindo, IconeSubindo } from './Icones.tsx'
import { LinhaDaMao } from './LinhaDaMao.tsx'

export function CartaoDoLeak({ leak, comSpot, aoEstudar }: { leak: Leak; comSpot: boolean; aoEstudar: () => void }) {
  const spot = spotPorId.get(leak.spot)!
  return (
    <li class="leak">
      <div class="topo-do-leak">
        <div>
          <h3>{fraseDoLeak(leak)}</h3>
          {comSpot && <p>{spot.name}</p>}
        </div>
        <p class="taxa">
          <b>
            {leak.rumo && <Rumo leak={leak} />}
            {porcento(leak.total.parcela)}
          </b>
          <small>
            {leak.total.erros} de {leak.total.maos}
          </small>
        </p>
      </div>
      <LinhaDaMao spot={spot} mao={leak.pior} maos={linhaDaFamilia(leak.pior)} />
      <button type="button" class="secundario" onClick={aoEstudar}>
        Estudar
      </button>
    </li>
  )
}

/** Aqui cair é bom: são erros. */
const Rumo = ({ leak: { rumo, antes, agora } }: { leak: Leak }) => (
  <span
    class={`rumo ${rumo === 'melhorando' ? 'bom' : 'ruim'}`}
    role="img"
    aria-label={`${rumo === 'melhorando' ? 'Melhorando' : 'Piorando'}: era ${porcento(antes.parcela)}, agora ${porcento(agora.parcela)}`}
  >
    {rumo === 'melhorando' ? <IconeCaindo /> : <IconeSubindo />}
  </span>
)

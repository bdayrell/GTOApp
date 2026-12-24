import { fraseDoLeak, type Leak } from '../../domain/leaks.ts'
import { linhaDaFamilia } from '../../domain/linha-da-mao.ts'
import { spotPorId } from '../dados.ts'
import { porcento } from '../formato.ts'
import { LinhaDaMao } from './LinhaDaMao.tsx'

const umaCasa = (n: number) => n.toFixed(1).replace('.', ',')

function andamento(l: Leak): string {
  if (l.rumo) {
    const verbo = l.rumo === 'melhorando' ? 'Melhorando' : 'Piorando'
    return ` ${verbo}: era ${porcento(l.antes.parcela)}, agora ${porcento(l.agora.parcela)}.`
  }
  return l.poucasMaos ? ' Ainda são poucas mãos.' : ''
}

export function CartaoDoLeak({ leak, aoEstudar }: { leak: Leak; aoEstudar: () => void }) {
  const spot = spotPorId.get(leak.spot)!
  return (
    <li class="leak">
      <div class="topo-do-leak">
        <div>
          <h3>{fraseDoLeak(leak)}</h3>
          <p>
            {spot.name}. Cerca de {umaCasa(leak.errosPor100)} erros a cada 100 mãos.{andamento(leak)}
          </p>
        </div>
        <p class="taxa">
          <b>{porcento(leak.total.parcela)}</b>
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

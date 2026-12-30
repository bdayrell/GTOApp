import { ACERTOS_PARA_FECHAR, fraseDoLeak, type Leak } from '../../domain/leaks.ts'
import { linhaDaFamilia } from '../../domain/linha-da-mao.ts'
import { spotPorId } from '../dados.ts'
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
          <b>{leak.recente.erros}</b>
          <small>
            {leak.recente.erros === 1 ? 'erro' : 'erros'} em {leak.recente.maos}
          </small>
        </p>
      </div>
      <LinhaDaMao spot={spot} mao={leak.pior} maos={linhaDaFamilia(leak.pior)} />
      <BarraDoLeak leak={leak} />
      <button type="button" class="secundario" onClick={aoEstudar}>
        Estudar
      </button>
    </li>
  )
}

/** Nove casas que enchem com acertos. Cheia em um dia só, espera você acertar em outro. */
export function BarraDoLeak({ leak: { acertos, faltaOutroDia } }: { leak: Leak }) {
  return (
    <div class="barra-do-leak" role="img" aria-label={`${acertos} de ${ACERTOS_PARA_FECHAR} acertos para corrigir${faltaOutroDia ? ', falta acertar em outro dia' : ''}`}>
      <span>
        {Array.from({ length: ACERTOS_PARA_FECHAR }, (_, i) => (
          <i key={i} class={i < acertos ? 'cheia' : ''} />
        ))}
      </span>
      {faltaOutroDia && <small>Acerte mais uma em outro dia</small>}
    </div>
  )
}

import { ACERTOS_PARA_FECHAR, type Leak } from '../../domain/leaks.ts'
import { linhaDaFamilia } from '../../domain/linha-da-mao.ts'
import { nomeDoLado, type GrupoDeLeaks } from '../../domain/reforco.ts'
import { spotPorId } from '../dados.ts'
import { LinhaDaMao } from './LinhaDaMao.tsx'

interface Props {
  grupo: GrupoDeLeaks
  comSpot: boolean
  /** Recebe os leaks a treinar: todos do cartão ou só a família tocada. */
  aoReforcar: (leaks: Leak[]) => void
}

/** Os leaks de um spot para o mesmo lado: um cartão só, com as famílias dentro. */
export function CartaoDoLeak({ grupo: { spot: id, direcao, leaks }, comSpot, aoReforcar }: Props) {
  const spot = spotPorId.get(id)!
  const maior = leaks[0]!
  const lado = nomeDoLado(direcao)
  return (
    <li class="leak">
      <h3>
        {comSpot ? `${spot.name}: ${lado}` : lado[0]!.toUpperCase() + lado.slice(1)}
      </h3>
      <LinhaDaMao spot={spot} mao={maior.pior} maos={linhaDaFamilia(maior.pior)} />
      <ul class="familias">
        {leaks.map((l) =>
          leaks.length === 1 ? (
            <li key={l.familia}>
              <Familia leak={l} />
            </li>
          ) : (
            <li key={l.familia}>
              <button type="button" aria-label={`Reforçar só ${l.familia}`} onClick={() => aoReforcar([l])}>
                <Familia leak={l} />
              </button>
            </li>
          ),
        )}
      </ul>
      <button type="button" class="secundario" onClick={() => aoReforcar(leaks)}>
        Reforçar
      </button>
    </li>
  )
}

const Familia = ({ leak: l }: { leak: Leak }) => (
  <>
    <span>
      <b>{l.familia}</b>
      <small>
        {l.recente.erros} {l.recente.erros === 1 ? 'erro' : 'erros'} em {l.recente.maos}
      </small>
    </span>
    <BarraDoLeak leak={l} />
  </>
)

/** Nove casas que enchem com acertos. Cheia em um dia só, espera você acertar em outro. */
function BarraDoLeak({ leak: { acertos, faltaOutroDia } }: { leak: Leak }) {
  return (
    <span class="barra-do-leak" role="img" aria-label={`${acertos} de ${ACERTOS_PARA_FECHAR} acertos para corrigir${faltaOutroDia ? ', falta acertar em outro dia' : ''}`}>
      <span>
        {Array.from({ length: ACERTOS_PARA_FECHAR }, (_, i) => (
          <i key={i} class={i < acertos ? 'cheia' : ''} />
        ))}
      </span>
      {faltaOutroDia && <small>Acerte mais uma em outro dia</small>}
    </span>
  )
}

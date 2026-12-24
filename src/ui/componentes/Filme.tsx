import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Decisao } from '../../domain/pontuacao.ts'
import type { MaoSorteada } from '../../domain/sorteio.ts'

interface Props {
  jogadas: MaoSorteada[]
  decisoes: Decisao[]
  /** A mão que ainda espera uma ação; ausente se já foi respondida. */
  atual?: MaoSorteada | undefined
  /** Índice da mão na mesa. */
  vendo: number
  aoVer: (indice: number) => void
}

/** A trilha crescida: na pausa, cada mão jogada vira uma casa que dá para tocar. */
export function Filme({ jogadas, decisoes, atual, vendo, aoVer }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const c = caixa.current!
    const casa = c.children[vendo] as HTMLElement | undefined
    if (casa) c.scrollLeft = casa.offsetLeft - (c.clientWidth - casa.offsetWidth) / 2
  }, [vendo])
  return (
    <div ref={caixa} class="filme" role="group" aria-label="Mãos desta sessão">
      {[...jogadas, ...(atual ? [atual] : [])].map((m, i) => (
        <button key={i} type="button" class={decisoes[i]?.nota ?? 'sem-nota'} aria-current={i === vendo} onClick={() => aoVer(i)}>
          {m.mao}
        </button>
      ))}
    </div>
  )
}

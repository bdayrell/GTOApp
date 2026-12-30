import { useState } from 'preact/hooks'
import type { Leak } from '../../domain/leaks.ts'
import { MAOS_DO_REFORCO_GERAL, nomeDoLado, type GrupoDeLeaks } from '../../domain/reforco.ts'
import { spotPorId } from '../dados.ts'
import { CartaoDoLeak } from './CartaoDoLeak.tsx'
import { Folha } from './Folha.tsx'
import { IconeProximo } from './Icones.tsx'
import { IconeDoSpot } from './MiniGrade.tsx'

interface Props {
  grupos: GrupoDeLeaks[]
  aoFechar: () => void
  aoReforcar: (leaks: Leak[]) => void
  aoReforcarTudo: () => void
}

/** O maior leak aberto; os outros em linha, que abrem no lugar dele; e um pouco de tudo no fim. */
export function FolhaDoReforco({ grupos, aoFechar, aoReforcar, aoReforcarTudo }: Props) {
  const [aberto, setAberto] = useState(0)
  return (
    <Folha titulo="Reforço" aoFechar={aoFechar}>
      {() => (
        <div class="reforco">
          {grupos.length > 0 && (
            <ul class="leaks">
              {grupos.map((g, i) =>
                i === aberto ? (
                  <CartaoDoLeak key={g.spot + g.direcao} grupo={g} comSpot aoReforcar={aoReforcar} />
                ) : (
                  <li key={g.spot + g.direcao}>
                    <button type="button" class="linha-do-reforco" onClick={() => setAberto(i)}>
                      <IconeDoSpot spot={spotPorId.get(g.spot)!} />
                      <span>
                        <b>{spotPorId.get(g.spot)!.name}</b>
                        <small>{nomeDoLado(g.direcao)}</small>
                        <i class="quanto" style={{ '--p': g.cheia }} />
                      </span>
                    </button>
                  </li>
                ),
              )}
            </ul>
          )}
          <button type="button" class="linha-do-reforco geral" onClick={aoReforcarTudo}>
            <span>
              <b>Um pouco de tudo</b>
              <small>
                {MAOS_DO_REFORCO_GERAL} mãos, {grupos.length > 0 ? 'metade dos seus leaks' : 'na borda dos ranges'}
              </small>
            </span>
            <IconeProximo />
          </button>
        </div>
      )}
    </Folha>
  )
}

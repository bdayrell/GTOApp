import { useEffect, useRef } from 'preact/hooks'
import { rotuloDaAcao, type IdAcao } from '../../domain/spot.ts'
import { Cartas } from '../componentes/Cartas.tsx'
import { Feedback } from '../componentes/Feedback.tsx'
import { Mesa } from '../componentes/Mesa.tsx'
import { spotPorId } from '../dados.ts'
import { acabou, type Sessao } from '../sessao.ts'

interface Props {
  sessao: Sessao
  aoResponder: (acao: IdAcao, ms: number) => void
  aoAvancar: () => void
  aoEncerrar: () => void
}

/** Ignora o segundo toque de um toque duplo, para não pular o feedback sem querer. */
const ESPERA_TOQUE_MS = 250

export function Treino({ sessao, aoResponder, aoAvancar, aoEncerrar }: Props) {
  const { atual, decisoes, respondida, configuracao } = sessao
  const spot = spotPorId.get(atual.spot)!
  const ultima = decisoes.at(-1)
  const numero = decisoes.length + (respondida ? 0 : 1)

  const desde = useRef(0)
  useEffect(() => {
    desde.current = performance.now()
    scrollTo(0, 0)
    // Saiu do app e voltou: o tempo da decisão recomeça.
    const voltou = () => {
      if (!document.hidden) desde.current = performance.now()
    }
    document.addEventListener('visibilitychange', voltou)
    return () => document.removeEventListener('visibilitychange', voltou)
  }, [atual, respondida])

  const tempo = () => performance.now() - desde.current

  return (
    <main class="treino">
      <header class="barra">
        <span>
          <b>
            {numero}
            {configuracao.total !== null && `/${configuracao.total}`}
          </b>{' '}
          {spot.name}
        </span>
        <button type="button" class="texto" onClick={aoEncerrar}>
          Encerrar
        </button>
      </header>

      {respondida && ultima ? (
        <Feedback spot={spot} decisao={ultima} cartas={atual.cartas} />
      ) : (
        <Mesa spot={spot}>
          <Cartas cartas={atual.cartas} />
        </Mesa>
      )}

      <div class="acoes">
        {respondida ? (
          <button type="button" class="principal" onClick={() => tempo() > ESPERA_TOQUE_MS && aoAvancar()}>
            {acabou(sessao) ? 'Ver relatório' : 'Próxima mão'}
          </button>
        ) : (
          spot.actions.map((a) => (
            <button
              key={a.id}
              type="button"
              class="acao"
              style={{ background: `var(--botao-${a.id})` }}
              onClick={() => tempo() > ESPERA_TOQUE_MS && aoResponder(a.id, tempo())}
            >
              {rotuloDaAcao(spot, a.id)}
            </button>
          ))
        )}
      </div>
    </main>
  )
}

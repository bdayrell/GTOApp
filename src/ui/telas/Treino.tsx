import { useEffect, useRef, useState } from 'preact/hooks'
import { notasDasAcoes, type Decisao, type Nota } from '../../domain/pontuacao.ts'
import { rotuloDaAcao, type IdAcao } from '../../domain/spot.ts'
import { Cartas } from '../componentes/Cartas.tsx'
import { Legenda } from '../componentes/Frequencias.tsx'
import { Grade, fundoDaMao } from '../componentes/Grade.tsx'
import { Mesa, MesaCompacta } from '../componentes/Mesa.tsx'
import { spotPorId } from '../dados.ts'
import { segundos } from '../formato.ts'
import { acabou, totalDeMaos, type Sessao } from '../sessao.ts'

interface Props {
  sessao: Sessao
  rangeAberto: boolean
  aoAlternarRange: () => void
  aoResponder: (acao: IdAcao, ms: number) => void
  aoAvancar: () => void
  aoEncerrar: () => void
}

/** Ignora o segundo toque de um toque duplo, para não responder ou pular sem querer. */
const ESPERA_TOQUE_MS = 250
/** Avançar sozinho (decisões, T5). */
const ESPERA_ACERTO_MS = 1000
const ESPERA_ACERTO_LENTO_MS = 1500
const ESPERA_ERRO_MS = 3000

const SINAL: Record<Nota, string> = { melhor: '✓✓', aceita: '✓', erro: '✗' }

function resposta(d: Decisao): string {
  if (d.nota === 'melhor') return '✓✓ Melhor ação'
  if (d.nota === 'aceita') return '✓ Ação aceita'
  return d.gravidade === 'grosseiro' ? '✗ Erro grosseiro' : '✗ Erro marginal'
}

const esperaDepoisDe = (d: Decisao) =>
  d.nota === 'erro' ? ESPERA_ERRO_MS : d.lento ? ESPERA_ACERTO_LENTO_MS : ESPERA_ACERTO_MS

export function Treino({ sessao, rangeAberto, aoAlternarRange, aoResponder, aoAvancar, aoEncerrar }: Props) {
  const { atual, decisoes, jogadas, respondida, configuracao } = sessao
  const desafio = configuracao.modo === 'desafio'
  const avancar = configuracao.modo === 'estudo' && configuracao.avancar
  const total = totalDeMaos(configuracao)
  /** Índice da mão anterior que está sendo revista; null = mão atual. */
  const [vendo, setVendo] = useState<number | null>(null)
  const [pausado, setPausado] = useState(false)

  const mostrada = vendo === null ? atual : jogadas[vendo]!
  const decisao = vendo !== null ? decisoes[vendo] : respondida ? decisoes.at(-1) : undefined
  const spot = spotPorId.get(mostrada.spot)!
  const comRange = rangeAberto && !desafio
  const numero = vendo !== null ? vendo + 1 : decisoes.length + (respondida ? 0 : 1)
  const anterior = vendo !== null ? vendo - 1 : decisoes.length - (respondida ? 2 : 1)
  const esperando = avancar && respondida && vendo === null && !pausado
  const espera = esperando ? esperaDepoisDe(decisoes.at(-1)!) : 0

  // Tempo da decisão: começa quando a mão aparece e recomeça ao voltar ao app.
  const desde = useRef(0)
  useEffect(() => {
    desde.current = performance.now()
    const voltou = () => {
      if (!document.hidden) desde.current = performance.now()
    }
    document.addEventListener('visibilitychange', voltou)
    return () => document.removeEventListener('visibilitychange', voltou)
  }, [atual, respondida, vendo === null])
  const tempo = () => performance.now() - desde.current

  useEffect(() => {
    setPausado(false)
    scrollTo(0, 0)
  }, [atual])

  const avancarAgora = useRef(aoAvancar)
  avancarAgora.current = aoAvancar
  useEffect(() => {
    if (!esperando) return
    const t = setTimeout(() => avancarAgora.current(), espera)
    return () => clearTimeout(t)
  }, [esperando, espera, atual])

  const notas = decisao ? notasDasAcoes(spot, mostrada.mao) : null
  const voltar = () => {
    setVendo(anterior)
    setPausado(true)
  }

  return (
    <main class={`treino ${desafio ? 'desafio' : ''} ${comRange ? 'com-range' : ''}`}>
      <header class="barra">
        <span class="onde">
          <b>
            {numero}
            {total !== null && `/${total}`}
          </b>{' '}
          {vendo !== null && <em class="revendo">revendo · </em>}
          {spot.name}
        </span>
        {!desafio && (
          <button type="button" class="alternar" aria-pressed={rangeAberto} onClick={aoAlternarRange}>
            Range
          </button>
        )}
        <button type="button" class="texto" onClick={aoEncerrar}>
          Encerrar
        </button>
      </header>

      {comRange ? (
        <MesaCompacta spot={spot}>
          <Cartas cartas={mostrada.cartas} pequenas />
        </MesaCompacta>
      ) : (
        <Mesa spot={spot}>
          <Cartas cartas={mostrada.cartas} />
        </Mesa>
      )}

      {comRange && (
        <section class="painel-range">
          <Grade
            rotulo={decisao ? `Range: ${spot.name}, mão ${mostrada.mao} em destaque` : `Range: ${spot.name}`}
            destaque={decisao ? mostrada.mao : null}
            celula={(m) => ({ fundo: fundoDaMao(spot.simples[m]!) })}
          />
          <Legenda spot={spot} />
        </section>
      )}

      <div class="acoes">
        {!desafio && (
          <p class={`resposta ${decisao?.nota ?? ''}`} role="status">
            {decisao && resposta(decisao)}
            {decisao?.lento && <span class="tempo"> · ⏱ {segundos(decisao.ms)}</span>}
          </p>
        )}
        <div class="botoes">
          {spot.actions.map((a) => {
            const nota = notas?.[a.id]
            return (
              <button
                key={a.id}
                type="button"
                class={`acao ${decisao ? (decisao.acao === a.id ? 'escolhida' : 'outra') : ''}`}
                style={{ background: `var(--${a.id})` }}
                disabled={decisao !== undefined}
                aria-label={nota ? `${rotuloDaAcao(spot, a.id)}: ${SINAL[nota]}` : undefined}
                onClick={() => tempo() > ESPERA_TOQUE_MS && aoResponder(a.id, tempo())}
              >
                {rotuloDaAcao(spot, a.id)}
                {nota && <span class={`sinal ${nota}`}>{SINAL[nota]}</span>}
              </button>
            )
          })}
        </div>
        {!desafio && (
          <div class="controles">
            <button type="button" class="secundario" disabled={anterior < 0} onClick={voltar}>
              ‹ Voltar
            </button>
            {vendo !== null ? (
              <button type="button" class="secundario" onClick={() => setVendo(null)}>
                Mão atual ›
              </button>
            ) : esperando ? (
              <button type="button" class="secundario contando" onClick={() => setPausado(true)}>
                <i class="contagem" style={{ animationDuration: `${espera}ms` }} aria-hidden="true" />
                Pausar
              </button>
            ) : respondida ? (
              <button
                type="button"
                class="principal"
                onClick={() => tempo() > ESPERA_TOQUE_MS && aoAvancar()}
              >
                {acabou(sessao) ? 'Ver relatório' : 'Próxima'}
              </button>
            ) : (
              <span class="vazio" />
            )}
          </div>
        )}
      </div>
    </main>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { MaoSorteada } from '../../domain/sorteio.ts'
import { notasDasAcoes, type Decisao, type Nota } from '../../domain/pontuacao.ts'
import { nomeDaAcao, rotuloDaAcao, type IdAcao, type Spot } from '../../domain/spot.ts'
import { Arena } from '../componentes/Arena.tsx'
import { Cartas } from '../componentes/Cartas.tsx'
import { Grade, fundoDaMao } from '../componentes/Grade.tsx'
import { IconeAnterior, IconeFechar } from '../componentes/Icones.tsx'
import { LinhaDaMao } from '../componentes/LinhaDaMao.tsx'
import { Mesa } from '../componentes/Mesa.tsx'
import { Trilha } from '../componentes/Trilha.tsx'
import { spotPorId } from '../dados.ts'
import { porcento } from '../formato.ts'
import { acabou, totalDeMaos, type Sessao } from '../sessao.ts'

interface Props {
  sessao: Sessao
  /** Arrastar as cartas responde (Ajustes). */
  arrastar: boolean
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
const SETA: Record<IdAcao, string> = { fold: '←', call: '→', raise: '↑' }
const TECLA: Record<string, IdAcao> = { ArrowLeft: 'fold', ArrowRight: 'call', ArrowUp: 'raise' }

const esperaDepoisDe = (d: Decisao) =>
  d.nota === 'erro' ? ESPERA_ERRO_MS : d.lento ? ESPERA_ACERTO_LENTO_MS : ESPERA_ACERTO_MS
const dicaDoGesto = (spot: Spot) =>
  `Arraste as cartas: ${spot.actions.map((a) => `${SETA[a.id]} ${nomeDaAcao(spot, a.id)}`).join(', ')}`

export function Treino({ sessao, arrastar, aoResponder, aoAvancar, aoEncerrar }: Props) {
  const { atual, decisoes, jogadas, respondida, configuracao } = sessao
  const desafio = configuracao.modo === 'desafio'
  const avancar = configuracao.modo === 'estudo' && configuracao.avancar
  const total = totalDeMaos(configuracao)
  /** Índice da mão anterior que está sendo revista; null = mão atual. */
  const [vendo, setVendo] = useState<number | null>(null)
  // Guardam a mão em que valem: na próxima, o range já nasce guardado e o avanço volta a correr.
  const [abertoNa, setAbertoNa] = useState<MaoSorteada | null>(null)
  const [pausadoNa, setPausadoNa] = useState<MaoSorteada | null>(null)
  const aberto = !desafio && abertoNa === atual

  const mostrada = vendo === null ? atual : jogadas[vendo]!
  const decisao = vendo !== null ? decisoes[vendo] : respondida ? decisoes.at(-1) : undefined
  const spot = spotPorId.get(mostrada.spot)!
  /** Índice da mão atual: não muda ao responder, só na próxima. */
  const indice = decisoes.length - (respondida ? 1 : 0)
  const anterior = (vendo ?? indice) - 1
  const podeResponder = !respondida && vendo === null
  const esperando = avancar && respondida && vendo === null && !aberto && pausadoNa !== atual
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
  const semToqueDuplo = (acao: () => void) => {
    if (tempo() > ESPERA_TOQUE_MS) acao()
  }

  const avancarAgora = useRef(aoAvancar)
  avancarAgora.current = aoAvancar
  useEffect(() => {
    if (!esperando) return
    const t = setTimeout(() => avancarAgora.current(), espera)
    return () => clearTimeout(t)
  }, [esperando, espera, atual])

  const responder = (acao: IdAcao) => aoResponder(acao, tempo())
  const segurar = () => setPausadoNa(atual)
  const abrir = (sim: boolean) => {
    setAbertoNa(sim ? atual : null)
    // Abrir ou guardar depois de responder deixa a mão na tela até você pedir a próxima.
    if (respondida) segurar()
  }
  const voltar = () => {
    setVendo(anterior)
    segurar()
  }

  const teclado = useRef<(e: KeyboardEvent) => void>(() => {})
  teclado.current = (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    const acao = TECLA[e.key]
    if (acao) {
      if (!podeResponder || !spot.actions.some((a) => a.id === acao)) return
      e.preventDefault()
      return semToqueDuplo(() => responder(acao))
    }
    if (e.key === ' ' || e.key === 'Enter') {
      // Quem anda com Tab usa espaço e Enter no botão em que está.
      if ((e.target as Element).matches('button:enabled:focus-visible')) return
      if (!respondida || vendo !== null) return
      e.preventDefault()
      return semToqueDuplo(aoAvancar)
    }
    if (desafio) return
    if (e.key.toLowerCase() === 'r') abrir(!aberto)
    else if (e.key === 'Escape' && aberto) abrir(false)
  }
  // Antes de a tela aparecer, para a primeira tecla não se perder.
  useLayoutEffect(() => {
    const ouvir = (e: KeyboardEvent) => teclado.current(e)
    addEventListener('keydown', ouvir)
    return () => removeEventListener('keydown', ouvir)
  }, [])

  const notas = decisao ? notasDasAcoes(spot, mostrada.mao) : null
  const numero = `${indice + 1}${total === null ? '' : ` de ${total}`}`

  return (
    <main class={`treino ${desafio ? 'desafio' : ''}`}>
      <header class="placa">
        <button type="button" class="redondo" aria-label="Encerrar" onClick={aoEncerrar}>
          <IconeFechar />
        </button>
        <p class="onde">
          <b>{spot.name}</b>
          <small>
            {vendo !== null ? `Revendo a mão ${vendo + 1}` : `${desafio ? 'Desafio' : 'Estudo'}, mão ${numero}`}
          </small>
        </p>
      </header>
      <Trilha
        decisoes={decisoes}
        total={total}
        agora={vendo ?? (respondida ? null : indice)}
        semNota={desafio}
      />

      <Arena
        key={indice}
        aberta={aberto}
        aoAbrir={abrir}
        aoPuxar={() => respondida && segurar()}
        range={
          desafio ? undefined : (
            <Grade
              rotulo={decisao ? `Range: ${spot.name}, mão ${mostrada.mao} em destaque` : `Range: ${spot.name}`}
              destaque={decisao ? mostrada.mao : null}
              celula={(m) => ({
                fundo: fundoDaMao(spot.simples[m]!),
                classe: spot.simples[m]!.fold === 1 ? 'quieta' : '',
              })}
            />
          )
        }
      >
        <Mesa spot={spot} decisao={decisao} />
        <Cartas cartas={mostrada.cartas} spot={spot} aoResponder={arrastar && podeResponder ? responder : null} />
      </Arena>

      <div class="comandos">
        {!desafio && (
          <div class="faixa">
            {decisao ? (
              <LinhaDaMao spot={spot} mao={mostrada.mao} />
            ) : aberto ? (
              <p>
                Sua mão: <b>{mostrada.mao}</b>
              </p>
            ) : (
              <>
                <p class="so-celular">{arrastar ? dicaDoGesto(spot) : 'Qual é a sua ação?'}</p>
                <p class="so-largo">{arrastar ? 'Clique, use o teclado ou arraste as cartas' : 'Clique ou use o teclado'}</p>
              </>
            )}
          </div>
        )}
        <div class="botoes">
          {spot.actions.map(({ id }) => {
            const nota = notas?.[id]
            const parcela = spot.simples[mostrada.mao]![id] ?? 0
            const rotulo = rotuloDaAcao(spot, id)
            const classe = decisao?.acao === id ? 'escolhida' : nota === 'erro' ? 'outra' : ''
            return (
              <button
                key={id}
                type="button"
                class={`acao ${classe}`}
                style={{ '--cor': `var(--${id})` }}
                disabled={!podeResponder}
                aria-label={nota ? `${rotulo}: ${SINAL[nota]} ${porcento(parcela)}` : rotulo}
                onClick={() => semToqueDuplo(() => responder(id))}
              >
                <span>
                  {rotulo}
                  <kbd>{SETA[id]}</kbd>
                </span>
                {nota && (
                  <>
                    <span class={`sinal ${nota}`}>
                      {SINAL[nota]} {porcento(parcela)}
                    </span>
                    <i style={{ width: `${parcela * 100}%` }} />
                  </>
                )}
              </button>
            )
          })}
        </div>
        {!desafio && (
          <div class="seguir">
            {anterior >= 0 && (
              <button type="button" class="antes" onClick={voltar}>
                <IconeAnterior />
                Anterior
              </button>
            )}
            {vendo !== null ? (
              <button type="button" class="secundario" onClick={() => setVendo(null)}>
                Voltar para a mão atual
              </button>
            ) : esperando ? (
              <button type="button" class="secundario" onClick={segurar}>
                <i class="conta" style={{ animationDuration: `${espera}ms` }} aria-hidden="true" />
                <span>Pausar</span>
              </button>
            ) : respondida ? (
              <button type="button" class="principal" onClick={() => semToqueDuplo(aoAvancar)}>
                {acabou(sessao) ? 'Ver relatório' : 'Próxima'}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </main>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { nomeDoPasso } from '../../domain/jornada.ts'
import { notasDasAcoes, type Nota } from '../../domain/pontuacao.ts'
import type { MaoSorteada } from '../../domain/sorteio.ts'
import { rotuloDaAcao, type IdAcao } from '../../domain/spot.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { Arena } from '../componentes/Arena.tsx'
import { Cartas } from '../componentes/Cartas.tsx'
import { Filme } from '../componentes/Filme.tsx'
import { pintura, Grade } from '../componentes/Grade.tsx'
import { IconeFechar, IconePausar, IconeProximo, IconeTreinar } from '../componentes/Icones.tsx'
import { LinhaDaMao } from '../componentes/LinhaDaMao.tsx'
import { Mesa } from '../componentes/Mesa.tsx'
import { Trilha } from '../componentes/Trilha.tsx'
import { spotPorId } from '../dados.ts'
import { porcento } from '../formato.ts'
import { acabou, totalDeMaos, type Sessao } from '../sessao.ts'

interface Props {
  sessao: Sessao
  /** Na pausa o tempo para, e as mãos jogadas ficam à mão para rever. */
  pausado: boolean
  prefs: Preferencias
  aoPausar: () => void
  aoContinuar: () => void
  aoResponder: (acao: IdAcao, ms: number) => void
  /** O range foi aberto antes da resposta. */
  aoOlhar: () => void
  aoAvancar: () => void
  aoEncerrar: () => void
}

/** Ignora o segundo toque de um toque duplo, para não responder ou pular sem querer. */
const ESPERA_TOQUE_MS = 250

const SINAL: Record<Nota, string> = { melhor: '✓✓', aceita: '✓', erro: '✗' }
const SETA: Record<IdAcao, string> = { fold: '←', call: '→', raise: '↑' }
const TECLA: Record<string, IdAcao> = { ArrowLeft: 'fold', ArrowRight: 'call', ArrowUp: 'raise' }

export function Treino({ sessao, pausado, prefs, aoPausar, aoContinuar, aoResponder, aoOlhar, aoAvancar, aoEncerrar }: Props) {
  const { atual, decisoes, jogadas, respondida, configuracao } = sessao
  const desafio = configuracao.modo === 'desafio'
  const { passo } = configuracao
  const nome = passo ? nomeDoPasso(passo.passo) : configuracao.modo === 'desafio' ? `Desafio ${nomeDaDificuldade(configuracao.n)}` : 'Estudo'
  const total = totalDeMaos(sessao)
  /** Índice da mão que está sendo revista; null = mão atual. Só na pausa. */
  const [revendo, setRevendo] = useState<number | null>(null)
  // Guarda a mão em que vale: na próxima, o range já nasce guardado.
  const [abertoNa, setAbertoNa] = useState<MaoSorteada | null>(null)

  /** Índice da mão atual: não muda ao responder, só na próxima. */
  const indice = decisoes.length - (respondida ? 1 : 0)
  const vendo = revendo ?? indice
  const naAtual = vendo === indice
  const mostrada = naAtual ? atual : jogadas[vendo]!
  const decisao = decisoes[vendo]
  const aberto = !desafio && abertoNa === mostrada
  const spot = spotPorId.get(mostrada.spot)!
  const podeResponder = !respondida && naAtual && !pausado
  const esperando = prefs.avancar && respondida && !pausado && !aberto
  const espera = esperando ? (decisao!.nota === 'erro' ? prefs.esperaErro : prefs.esperaAcerto) : 0

  // Tempo da decisão: começa quando a mão aparece e recomeça ao voltar da pausa.
  const desde = useRef(0)
  useEffect(() => {
    desde.current = performance.now()
  }, [atual, respondida, pausado])
  const tempo = () => performance.now() - desde.current
  const semToqueDuplo = (acao: () => void) => {
    if (tempo() > ESPERA_TOQUE_MS) acao()
  }

  // O range aberto ocupa um passo no histórico: o voltar do Android fecha ele antes de pausar.
  const abrir = (sim: boolean) => {
    if (sim === aberto) return
    if (!sim) return history.back()
    history.pushState(null, '')
    setAbertoNa(mostrada)
    if (naAtual && !respondida) aoOlhar()
  }
  useEffect(() => {
    const voltou = () => setAbertoNa(null)
    addEventListener('popstate', voltou)
    return () => removeEventListener('popstate', voltou)
  }, [])
  const pausar = () => {
    if (!aberto) return aoPausar()
    setAbertoNa(null)
    history.go(-2)
  }
  const avancar = () => {
    if (aberto && !acabou(sessao)) history.back()
    aoAvancar()
  }

  const agora = useRef({ pausar, avancar, pausado })
  agora.current = { pausar, avancar, pausado }
  useEffect(() => {
    if (!esperando) return
    const t = setTimeout(() => agora.current.avancar(), espera)
    return () => clearTimeout(t)
  }, [esperando, espera, atual])
  // Saiu do app: a mão espera você voltar.
  useEffect(() => {
    const saiu = () => document.hidden && !agora.current.pausado && agora.current.pausar()
    document.addEventListener('visibilitychange', saiu)
    return () => document.removeEventListener('visibilitychange', saiu)
  }, [])

  const responder = (acao: IdAcao) => aoResponder(acao, tempo())
  const ver = (i: number) => {
    if (i < 0 || i > indice) return
    setRevendo(i === indice ? null : i)
    if (!pausado) pausar()
    else setAbertoNa(null)
  }
  const continuar = () => {
    setRevendo(null)
    setAbertoNa(null)
    if (respondida) {
      const fim = acabou(sessao)
      aoAvancar()
      if (fim) return
    }
    aoContinuar()
  }

  const teclado = useRef<(e: KeyboardEvent) => void>(() => {})
  teclado.current = (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    const tecla = e.key.toLowerCase()
    if (tecla === 'r' && !desafio) return abrir(!aberto)
    if (tecla === 'escape' && aberto) return abrir(false)
    const segue = e.key === ' ' || e.key === 'Enter'
    // Quem anda com Tab usa espaço e Enter no botão em que está.
    if (segue && (e.target as Element).matches('button:enabled:focus-visible')) return
    if (pausado) {
      // Na pausa as setas andam nas mãos; jogando, elas respondem.
      const passo = { arrowleft: -1, arrowright: 1 }[tecla]
      if (passo) ver(vendo + passo)
      else if (segue || tecla === 'p' || tecla === 'escape') continuar()
      else return
      return e.preventDefault()
    }
    if (tecla === 'p' || tecla === 'escape') return pausar()
    const acao = TECLA[e.key]
    if (acao) {
      if (!podeResponder || !spot.actions.some((a) => a.id === acao)) return
      e.preventDefault()
      return semToqueDuplo(() => responder(acao))
    }
    if (segue && respondida) {
      e.preventDefault()
      semToqueDuplo(avancar)
    }
  }
  // Antes de a tela aparecer, para a primeira tecla não se perder.
  useLayoutEffect(() => {
    const ouvir = (e: KeyboardEvent) => teclado.current(e)
    addEventListener('keydown', ouvir)
    return () => removeEventListener('keydown', ouvir)
  }, [])

  // Na pausa as cartas voltam à mesa, para reler a mão.
  const foi = decisao && !pausado ? decisao.acao : null
  const notas = decisao ? notasDasAcoes(spot, mostrada.mao) : null
  const comLinha = !desafio && decisao && (pausado || prefs.linha === 'sempre' || (prefs.linha === 'erro' && decisao.nota === 'erro'))
  const numero = `${vendo + 1}${total === null ? '' : `/${total}`}`

  return (
    <main class={`treino ${desafio ? 'desafio' : ''} ${pausado ? 'pausado' : ''}`}>
      <header class="placa">
        <button type="button" class="redondo" aria-label="Encerrar" onClick={aoEncerrar}>
          <IconeFechar />
        </button>
        {pausado ? (
          <p class="onde">
            <b>{spot.name}</b>
            <small>
              {nome}, mão {vendo + 1}
              {total === null ? '' : ` de ${total}`}
            </small>
          </p>
        ) : (
          <button type="button" class="andamento" aria-label={`Mão ${numero}. Rever as mãos`} disabled={decisoes.length === 0} onClick={() => ver(respondida ? indice : indice - 1)}>
            <Trilha decisoes={decisoes} total={total} agora={respondida ? null : indice} />
            <small>
              <span>{passo ? nomeDoPasso(passo.passo) : desafio ? 'Desafio' : 'Estudo'}</span>
              <span>{numero}</span>
            </small>
          </button>
        )}
        <button type="button" class={`redondo pausar ${pausado ? 'sol' : ''}`} aria-label={pausado ? 'Continuar' : 'Pausar'} onClick={pausado ? continuar : pausar}>
          {pausado ? <IconeTreinar /> : <IconePausar />}
        </button>
      </header>
      {pausado && <Filme jogadas={jogadas} decisoes={decisoes} atual={respondida ? undefined : atual} vendo={vendo} aoVer={ver} />}

      <Arena
        key={vendo}
        aberta={aberto}
        aoAbrir={abrir}
        aoAnterior={vendo > 0 ? () => ver(vendo - 1) : undefined}
        aoProxima={pausado && vendo < indice ? () => ver(vendo + 1) : undefined}
        range={
          desafio ? undefined : (
            <Grade
              rotulo={decisao ? `Range: ${spot.name}, mão ${mostrada.mao} em destaque` : `Range: ${spot.name}`}
              destaque={decisao ? mostrada.mao : null}
              celula={(m) => pintura(spot, m)}
            />
          )
        }
      >
        <Mesa spot={spot} decisao={decisao} foldadas={foi === 'fold' ? mostrada.cartas : null} />
        <Cartas
          cartas={mostrada.cartas}
          spot={spot}
          saiEm={espera}
          foi={foi}
          aoResponder={prefs.gestos && podeResponder ? responder : null}
        />
        {comLinha && <LinhaDaMao spot={spot} mao={mostrada.mao} />}
        {respondida && !prefs.avancar && !pausado && (
          <button type="button" class="seguir" aria-label={acabou(sessao) ? 'Ver resultado' : 'Próxima'} onClick={() => semToqueDuplo(avancar)}>
            <IconeProximo />
          </button>
        )}
      </Arena>

      <div class="comandos">
        {pausado && (
          <button type="button" class="principal" onClick={continuar}>
            {!naAtual ? 'Voltar para a mão atual' : respondida && acabou(sessao) ? 'Ver resultado' : 'Continuar'}
          </button>
        )}
        <div class="botoes" hidden={pausado && !decisao}>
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
                      {SINAL[nota]} {!desafio && porcento(parcela)}
                    </span>
                    {!desafio && <i style={{ width: `${parcela * 100}%` }} />}
                  </>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </main>
  )
}

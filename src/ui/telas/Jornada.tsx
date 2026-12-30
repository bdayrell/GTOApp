import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Desafio, EstadoDoSpot, Passo } from '../../domain/jornada.ts'
import type { Leak } from '../../domain/leaks.ts'
import type { GrupoDeLeaks } from '../../domain/reforco.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import { FichaDoSpot, FichaVazia } from '../componentes/FichaDoSpot.tsx'
import { Folha } from '../componentes/Folha.tsx'
import { FolhaDoReforco } from '../componentes/FolhaDoReforco.tsx'
import { IconeTreinar } from '../componentes/Icones.tsx'
import { PassosDoSpot, tituloDoPasso } from '../componentes/PassosDoSpot.tsx'
import { BARRACA, INICIAR, MESA, PARADAS, desenharMontanha, enquadrar, noCaminho, type Momento, type Quadro } from '../montanha.ts'
import { semMovimento } from '../useCarrossel.ts'

export interface Parado {
  feitas: number
  /** null = até parar. */
  total: number | null
}

interface Props {
  estados: EstadoDoSpot[]
  foco: EstadoDoSpot
  grupos: GrupoDeLeaks[]
  aviso?: string | undefined
  /** Os treinos que ficaram no meio. */
  parado: Record<'passo' | 'livre' | 'reforco', Parado | null>
  /** Continua o passo, se foi ele que parou. */
  aoTreinar: (passo: Desafio) => void
  /** Volta ao treino livre ou ao reforço que parou. */
  aoContinuar: () => void
  aoReforcar: (leaks: Leak[]) => void
  aoReforcarTudo: () => void
  aoTreinarLivre: () => void
}

const PARADA_DO_PASSO: Record<Passo, number> = { base: 2, 'base-2': 2, subida: 3, cume: 4, travessia: 5 }
const MOMENTO: Record<Passo, Momento> = { base: 0, 'base-2': 0, subida: 1, cume: 2, travessia: 3 }
export const momentoDo = (atual: Passo | null): Momento => (atual ? MOMENTO[atual] : 3)

/** Em que paradas do desenho este spot pisa. A base de duas partes usa as duas de baixo. */
const paradasDe = (passos: Passo[]) => passos.map((p) => (p === 'base' && passos.includes('base-2') ? 1 : PARADA_DO_PASSO[p]))

const SUBIDA_MS = 1500
const TOPO_MS = 1100

/** A ficha que você viu por último: na volta do treino ela anda dali até a parada nova. */
let vista: { spot: string; feitos: number } | null = null

export function Jornada(props: Props) {
  const { estados, foco, grupos, aviso, parado, aoTreinar, aoContinuar, aoReforcar, aoReforcarTudo, aoTreinarLivre } = props
  // Dominou um spot: a ficha termina o caminho dele antes de a próxima montanha aparecer.
  const [mostrado, setMostrado] = useState(() => {
    const anterior = vista && vista.spot !== foco.spot.id ? estados.find((e) => e.spot.id === vista!.spot) : undefined
    return anterior?.estado === 'dominado' && vista!.feitos < anterior.feitos && !semMovimento() ? anterior : foco
  })
  const [saindo, setSaindo] = useState(false)
  const [folha, setFolha] = useState<'passos' | 'reforco' | null>(null)
  const { spot, ficha, passos, feitos, atual } = mostrado
  const chegando = mostrado !== foco

  const paradas = useMemo(() => paradasDe(passos), [passos])
  const aqui = feitos === 0 ? 0 : paradas[feitos - 1]!
  const alvo = atual ? paradas[feitos]! : null

  const tela = useRef<HTMLCanvasElement>(null)
  const peca = useRef<HTMLButtonElement>(null)
  const [quadro, setQuadro] = useState<Quadro | null>(null)
  const perfil = useMemo(() => perfilDaSerra([spot]), [spot])
  useLayoutEffect(() => {
    const desenhar = () => {
      const c = tela.current
      if (!c?.clientWidth) return
      desenharMontanha(c, { perfil, momento: momentoDo(atual), aqui, alvo, paradas })
      setQuadro(enquadrar(c))
    }
    desenhar()
    const olheiro = new ResizeObserver(desenhar)
    olheiro.observe(tela.current!)
    return () => olheiro.disconnect()
  }, [perfil, atual, aqui, alvo])

  const pousar = (p: [number, number]) => {
    if (!quadro || !peca.current) return
    Object.assign(peca.current.style, quadro.naTela([p[0], p[1] + 5]))
  }
  useLayoutEffect(() => {
    if (!quadro) return
    const antes = vista?.spot === spot.id ? Math.min(vista.feitos, feitos) : feitos
    const de = antes === 0 ? 0 : paradas[antes - 1]!
    // Só vale como vista quando chega: na saída do treino esta tela pode aparecer por um instante.
    const chegar = () => {
      vista = { spot: spot.id, feitos }
      pousar(PARADAS[aqui]!)
    }
    if (de === aqui || semMovimento()) {
      chegar()
      return
    }
    let voo = 0
    let inicio: number | null = null
    const quadroDaVolta = (t: number) => {
      inicio ??= t
      const f = Math.min(1, (t - inicio) / SUBIDA_MS)
      if (f === 1) return chegar()
      pousar(noCaminho(de, aqui, f * f * (3 - 2 * f)))
      voo = requestAnimationFrame(quadroDaVolta)
    }
    pousar(PARADAS[de]!)
    voo = requestAnimationFrame(quadroDaVolta)
    return () => cancelAnimationFrame(voo)
  }, [quadro, spot, feitos])
  useEffect(() => {
    if (!chegando) return
    const some = setTimeout(() => setSaindo(true), SUBIDA_MS + TOPO_MS)
    const troca = setTimeout(() => {
      setMostrado(foco)
      setSaindo(false)
    }, SUBIDA_MS + TOPO_MS + 350)
    return () => {
      clearTimeout(some)
      clearTimeout(troca)
    }
  }, [chegando])

  const escala = Math.min(1.25, quadro?.escala ?? 1)
  const tamanho = (y: number) => (44 + Math.max(0, (y - 247) / 381) * 10) * escala
  const passoParado = chegando ? null : parado.passo
  const quantas = (p: Parado | null) => p && (p.total ? `${p.feitas} de ${p.total}` : `mão ${p.feitas + 1}`)
  const nomeAtual = atual ? tituloDoPasso(atual, passos) : 'Dominado'

  return (
    <main class={`jornada ${saindo ? 'saindo' : ''}`}>
      <canvas ref={tela} aria-hidden="true" />
      <header>
        <h1>{spot.name}</h1>
        <p>{nomeAtual}</p>
        {aviso && <p class="recado" role="alert">{aviso}</p>}
      </header>
      {quadro && (
        <>
          {alvo !== null && (
            <span class="peca vazia" style={quadro.naTela([PARADAS[alvo]![0], PARADAS[alvo]![1] - 5])}>
              <FichaVazia valor={ficha} tamanho={tamanho(PARADAS[alvo]![1]) * 0.8} />
            </span>
          )}
          <button ref={peca} type="button" class="peca" aria-label={`Passos de ${spot.name}`} onClick={() => setFolha('passos')}>
            <FichaDoSpot valor={ficha} tamanho={tamanho(PARADAS[aqui]![1])} />
          </button>
          <button
            type="button"
            class="ir"
            aria-label={passoParado ? `Continuar ${nomeAtual}, ${passoParado.feitas} de ${passoParado.total}` : `Iniciar ${nomeAtual}`}
            style={{ ...quadro.naTela(INICIAR), '--d': `${Math.max(56, 66 * escala)}px` }}
            onClick={() => aoTreinar(foco.atual ?? foco.passos.at(-1)!)}
          >
            {passoParado && <AnelDoParado parado={passoParado} />}
            <IconeTreinar />
          </button>
          <button type="button" class="lugar-na-base" style={quadro.naTela(BARRACA)} onClick={parado.reforco ? aoContinuar : () => setFolha('reforco')}>
            Reforço
            {parado.reforco && <small>{quantas(parado.reforco)}</small>}
          </button>
          <button type="button" class="lugar-na-base" style={quadro.naTela(MESA)} onClick={parado.livre ? aoContinuar : aoTreinarLivre}>
            Treino livre
            {parado.livre && <small>{quantas(parado.livre)}</small>}
          </button>
        </>
      )}
      {folha === 'reforco' && <FolhaDoReforco grupos={grupos} aoFechar={() => setFolha(null)} aoReforcar={aoReforcar} aoReforcarTudo={aoReforcarTudo} />}
      {folha === 'passos' && (
        <Folha titulo={spot.name} aoFechar={() => setFolha(null)}>
          {() => <PassosDoSpot estado={mostrado} aoTreinar={aoTreinar} />}
        </Folha>
      )}
    </main>
  )
}

/** Em volta do ▶, quanto já foi do treino que ficou no meio. */
export const AnelDoParado = ({ parado: { feitas, total } }: { parado: Parado }) => (
  <svg class="andou" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="47" />
    {total && <circle class="feito" cx="50" cy="50" r="47" pathLength="1" stroke-dasharray={`${feitas / total} 1`} />}
  </svg>
)

import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { IconeAnterior, IconeProximo, IconeSpots } from './Icones.tsx'

/** Quanto o dedo anda na horizontal antes de virar arrasto; menos que isto é toque. */
const FOLGA_DO_TOQUE_PX = 10
/** Puxar menos de um terço volta ao lugar. */
const PARTE_PARA_TROCAR = 0.3
/** Quanto da largura a mesa anda para voltar uma mão. */
const PARTE_PARA_VOLTAR = 0.3

interface Props {
  /** Mesa e cartas, que ficam embaixo do range. */
  children: ComponentChildren
  /** A grade que fica na aba. Ausente no desafio, que não tem range. */
  range?: ComponentChildren
  aberta: boolean
  aoAbrir: (aberta: boolean) => void
  /** Volta para a mão anterior; ausente na primeira. */
  aoVoltar?: (() => void) | undefined
  /** O dedo começou a puxar: hora de segurar o avanço automático. */
  aoPuxar: () => void
}

/**
 * A mesa e a aba do range, que desliza sobre ela. A variável --p vai de 0 (guardada) a 1 (aberta):
 * o dedo mexe nela direto e o CSS desenha gaveta, desfoque e cartas a partir dela.
 */
export function Arena({ children, range, aberta, aoAbrir, aoVoltar, aoPuxar }: Props) {
  const arena = useRef<HTMLDivElement>(null)
  const gaveta = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ dedo: number; x: number; y: number; p: number; v: number; ativo: boolean } | null>(null)
  const acabouDeArrastar = useRef(false)
  const base = aberta ? 1 : 0

  const comecou = (e: PointerEvent) => {
    // As cartas têm prioridade: arrastá-las responde, e nunca abre o range.
    if ((!range && !aoVoltar) || gesto.current || e.button !== 0 || (e.target as Element).closest('.arrastavel')) return
    acabouDeArrastar.current = false
    gesto.current = { dedo: e.pointerId, x: e.clientX, y: e.clientY, p: base, v: 0, ativo: false }
  }
  const moveu = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    const dx = e.clientX - g.x
    if (!g.ativo) {
      if (Math.abs(dx) < FOLGA_DO_TOQUE_PX || Math.abs(dx) < Math.abs(e.clientY - g.y)) return
      g.ativo = true
      arena.current!.setPointerCapture(e.pointerId)
      arena.current!.classList.add('puxando')
      aoPuxar()
    }
    // Com o range guardado, a mesa vai para os dois lados: esquerda mostra o range, direita volta uma mão.
    const volta = aberta || !aoVoltar ? 0 : Math.max(0, Math.min(1, dx / (arena.current!.clientWidth * PARTE_PARA_VOLTAR)))
    g.v = volta
    arena.current!.style.setProperty('--v', String(volta))
    if (!gaveta.current) return
    g.p = Math.max(0, Math.min(1, base - dx / gaveta.current.clientWidth))
    arena.current!.style.setProperty('--p', String(g.p))
  }
  const soltou = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    gesto.current = null
    if (!g.ativo) {
      const naMesa = !(e.target as Element).closest('.gaveta')
      if (aberta && naMesa && e.type === 'pointerup') aoAbrir(false)
      return
    }
    acabouDeArrastar.current = true
    const caixa = arena.current!
    caixa.classList.remove('puxando')
    // Fixa o ponto onde o dedo parou, para o resto do caminho sair dali.
    void caixa.offsetWidth
    caixa.style.removeProperty('--p')
    caixa.style.removeProperty('--v')
    if (g.v === 1 && e.type === 'pointerup') return aoVoltar?.()
    aoAbrir(e.type === 'pointercancel' ? aberta : aberta ? g.p > 1 - PARTE_PARA_TROCAR : g.p > PARTE_PARA_TROCAR)
  }

  return (
    <div
      ref={arena}
      class={`arena ${range ? 'tem-aba' : ''} ${aberta ? 'aberta' : ''}`}
      onPointerDown={comecou}
      onPointerMove={moveu}
      onPointerUp={soltou}
      onPointerCancel={soltou}
    >
      {children}
      {aoVoltar && (
        <button
          type="button"
          class="aba volta"
          onClick={(e) => {
            if (acabouDeArrastar.current && e.detail > 0) return
            aoVoltar()
          }}
        >
          <IconeAnterior />
          <b>Anterior</b>
        </button>
      )}
      {range && (
        <div ref={gaveta} class="gaveta">
          <button
            type="button"
            class="aba"
            aria-expanded={aberta}
            onClick={(e) => {
              // O navegador ainda manda um clique no fim do arrasto. Pelo teclado, detail é 0.
              if (acabouDeArrastar.current && e.detail > 0) return
              aoAbrir(!aberta)
            }}
          >
            {aberta ? <IconeProximo /> : <IconeSpots />}
            <b>Range</b>
          </button>
          <div class="folha-range" inert={!aberta}>
            {range}
          </div>
        </div>
      )}
    </div>
  )
}

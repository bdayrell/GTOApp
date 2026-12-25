import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { IconeFechar, IconeSpots } from './Icones.tsx'

/** Antes disto ainda pode ser um toque, ou o dedo subindo. */
const FOLGA_DO_TOQUE_PX = 12
/** Quanto da largura a mesa anda para trocar de mão. */
const PARTE_PARA_TROCAR = 0.22

interface Props {
  children: ComponentChildren
  /** Ausente no desafio. */
  range?: ComponentChildren
  aberta: boolean
  aoAbrir: (aberta: boolean) => void
  /** Puxar a mesa para o lado anda nas mãos: -1 é a anterior. Ausente quando não há mão daquele lado. */
  aoAnterior?: (() => void) | undefined
  aoProxima?: (() => void) | undefined
}

/**
 * A mesa e o range, que cresce a partir do botão ao lado das cartas. Para os lados, o dedo só anda no tempo:
 * nada depende da borda da tela, que no Android é o gesto de voltar.
 */
export function Arena({ children, range, aberta, aoAbrir, aoAnterior, aoProxima }: Props) {
  const arena = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ dedo: number; x: number; y: number; v: number; ativo: boolean } | null>(null)

  const comecou = (e: PointerEvent) => {
    // As cartas têm prioridade: arrastá-las responde.
    if (aberta || gesto.current || e.button !== 0 || (e.target as Element).closest('.arrastavel, button')) return
    gesto.current = { dedo: e.pointerId, x: e.clientX, y: e.clientY, v: 0, ativo: false }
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
    }
    const parte = Math.max(-1, Math.min(1, dx / (arena.current!.clientWidth * PARTE_PARA_TROCAR)))
    g.v = parte > 0 ? (aoAnterior ? parte : 0) : aoProxima ? parte : 0
    arena.current!.style.setProperty('--v', String(g.v))
  }
  const soltou = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    gesto.current = null
    if (!g.ativo) return
    arena.current!.classList.remove('puxando')
    arena.current!.style.removeProperty('--v')
    if (e.type !== 'pointerup') return
    if (g.v === 1) aoAnterior?.()
    else if (g.v === -1) aoProxima?.()
  }

  return (
    <div
      ref={arena}
      class={`arena ${range ? 'tem-range' : ''} ${aberta ? 'aberta' : ''}`}
      onPointerDown={comecou}
      onPointerMove={moveu}
      onPointerUp={soltou}
      onPointerCancel={soltou}
      // Soltar as cartas depois de arrastar também vira clique, e não é para guardar o range.
      onClick={(e) => aberta && !(e.target as Element).closest('.cartas') && aoAbrir(false)}
    >
      {children}
      {range && (
        <>
          <button
            type="button"
            class="botao-range"
            aria-expanded={aberta}
            onClick={(e) => {
              // O ícone troca ao abrir, e a mesa não saberia mais que o toque foi aqui.
              e.stopPropagation()
              // Tocado, larga o foco: o espaço seguinte é da próxima mão, não do range.
              if (e.detail) e.currentTarget.blur()
              aoAbrir(!aberta)
            }}
          >
            {aberta ? <IconeFechar /> : <IconeSpots />}
            <b>{aberta ? 'Fechar' : 'Range'}</b>
          </button>
          <div class="painel-range" inert={!aberta}>
            {range}
          </div>
        </>
      )}
    </div>
  )
}

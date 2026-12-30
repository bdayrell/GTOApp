import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { IconeProximo } from './Icones.tsx'

/** Antes disto ainda pode ser um toque, ou o dedo subindo. */
const FOLGA_DO_TOQUE_PX = 12
/** Quanto da largura a mesa anda para trocar de mão. */
const PARTE_PARA_TROCAR = 0.22
/** O range vem inteiro quando o dedo anda esta parte da largura; solto antes da metade, volta. */
const PARTE_PARA_PUXAR = 0.55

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

interface Gesto {
  dedo: number
  x: number
  y: number
  v: number
  ativo: boolean
  /** O dedo começou no puxador: traz ou guarda o range, em vez de andar nas mãos. */
  puxador: boolean
}

/**
 * A mesa e o range, que vem da esquerda pelo puxador, com um toque ou arrastando. O puxador avança para dentro:
 * nada depende da borda da tela, que no Android é o gesto de voltar.
 */
export function Arena({ children, range, aberta, aoAbrir, aoAnterior, aoProxima }: Props) {
  const arena = useRef<HTMLDivElement>(null)
  const gesto = useRef<Gesto | null>(null)
  /** Soltar o puxador depois de arrastar também vira clique, e não é para abrir e fechar. */
  const arrastou = useRef(false)

  // O range fica onde o dedo deixou até a tela mudar de estado; daí o CSS leva até o fim.
  useLayoutEffect(() => {
    arena.current!.style.removeProperty('--p')
  }, [aberta])

  const comecou = (e: PointerEvent) => {
    if (gesto.current || e.button !== 0) return
    const alvo = e.target as Element
    const puxador = alvo.closest('.puxador') !== null
    arrastou.current = false
    // As cartas têm prioridade: arrastá-las responde.
    if (!puxador && (aberta || alvo.closest('.arrastavel, button'))) return
    gesto.current = { dedo: e.pointerId, x: e.clientX, y: e.clientY, v: 0, ativo: false, puxador }
  }
  const moveu = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    const caixa = arena.current!
    const dx = e.clientX - g.x
    if (!g.ativo) {
      if (Math.abs(dx) < FOLGA_DO_TOQUE_PX || Math.abs(dx) < Math.abs(e.clientY - g.y)) return
      g.ativo = true
      caixa.setPointerCapture(e.pointerId)
      caixa.classList.add('puxando')
    }
    if (g.puxador) {
      const andou = dx / Math.min(420, caixa.clientWidth * PARTE_PARA_PUXAR)
      g.v = Math.max(0, Math.min(1, (aberta ? 1 : 0) + andou))
      return caixa.style.setProperty('--p', String(g.v))
    }
    const parte = Math.max(-1, Math.min(1, dx / (caixa.clientWidth * PARTE_PARA_TROCAR)))
    g.v = parte > 0 ? (aoAnterior ? parte : 0) : aoProxima ? parte : 0
    caixa.style.setProperty('--v', String(g.v))
  }
  const soltou = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    gesto.current = null
    if (!g.ativo) return
    const caixa = arena.current!
    caixa.classList.remove('puxando')
    if (g.puxador) {
      arrastou.current = true
      const abre = e.type === 'pointerup' ? (aberta ? g.v > 0.7 : g.v > 0.3) : aberta
      if (abre === aberta) caixa.style.removeProperty('--p')
      else aoAbrir(abre)
      return
    }
    caixa.style.removeProperty('--v')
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
      // Soltar as cartas ou o puxador depois de arrastar também vira clique, e não é para guardar o range.
      onClick={(e) => aberta && !arrastou.current && !(e.target as Element).closest('.cartas') && aoAbrir(false)}
    >
      {children}
      {range && (
        <>
          <button
            type="button"
            class="puxador"
            aria-label={aberta ? 'Guardar o range' : 'Range'}
            aria-expanded={aberta}
            onClick={(e) => {
              e.stopPropagation()
              if (arrastou.current) return
              // Tocado, larga o foco: o espaço seguinte é da próxima mão, não do range.
              if (e.detail) e.currentTarget.blur()
              aoAbrir(!aberta)
            }}
          >
            <i>
              <IconeProximo />
            </i>
          </button>
          <div class="painel-range" inert={!aberta}>
            {range}
          </div>
        </>
      )}
    </div>
  )
}

import type { RefObject } from 'preact'
import { useRef } from 'preact/hooks'
import type { ModoDaSessao } from '../../domain/progresso.ts'

const MODOS: { modo: ModoDaSessao; nome: string }[] = [
  { modo: 'estudo', nome: 'Estudo' },
  { modo: 'desafio', nome: 'Desafio' },
]
/** Quanto o dedo anda antes de virar arrasto; menos que isto é toque. */
const FOLGA_DO_TOQUE_PX = 10
/** Basta passar um terço do caminho para trocar. */
const PARTE_PARA_TROCAR = 0.3

interface Props {
  modo: ModoDaSessao
  /** Quem desenha a paisagem também move a chave, pela variável --p (0 = estudo, 1 = desafio). */
  caixa: RefObject<HTMLDivElement | null>
  posicao: () => number
  aoArrastar: (p: number) => void
  aoEscolher: (modo: ModoDaSessao) => void
}

/** Chave pequena que desliza com o dedo ou com um toque. */
export function ChaveDeModo({ modo, caixa, posicao, aoArrastar, aoEscolher }: Props) {
  const gesto = useRef<{ x: number; y: number; base: number; p: number; ativo: boolean } | null>(null)
  const acabouDeArrastar = useRef(false)

  const comecou = (e: PointerEvent) => {
    acabouDeArrastar.current = false
    const base = posicao()
    gesto.current = { x: e.clientX, y: e.clientY, base, p: base, ativo: false }
  }
  const moveu = (e: PointerEvent) => {
    const g = gesto.current
    if (!g) return
    const dx = e.clientX - g.x
    if (!g.ativo) {
      if (Math.abs(dx) < FOLGA_DO_TOQUE_PX || Math.abs(dx) < Math.abs(e.clientY - g.y)) return
      g.ativo = true
      caixa.current!.setPointerCapture(e.pointerId)
    }
    g.p = Math.max(0, Math.min(1, g.base + dx / (caixa.current!.clientWidth / 2)))
    aoArrastar(g.p)
  }
  const soltou = () => {
    const g = gesto.current
    gesto.current = null
    if (!g?.ativo) return
    acabouDeArrastar.current = true
    const limite = g.base < 0.5 ? PARTE_PARA_TROCAR : 1 - PARTE_PARA_TROCAR
    aoEscolher(g.p > limite ? 'desafio' : 'estudo')
  }

  return (
    <div
      ref={caixa}
      class="modos"
      role="group"
      aria-label="Modo"
      onPointerDown={comecou}
      onPointerMove={moveu}
      onPointerUp={soltou}
      onPointerCancel={soltou}
    >
      <i />
      {MODOS.map((m) => (
        <button
          key={m.modo}
          type="button"
          aria-pressed={m.modo === modo}
          onClick={(e) => {
            // O navegador ainda manda um clique no fim do arrasto. Pelo teclado, detail é 0.
            if (acabouDeArrastar.current && e.detail > 0) return
            aoEscolher(m.modo)
          }}
        >
          {m.nome}
        </button>
      ))}
    </div>
  )
}

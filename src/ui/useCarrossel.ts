import { useLayoutEffect, useRef } from 'preact/hooks'

interface Opcoes {
  total: number
  pagina: number
  /** A cada quadro do arrasto, com a posição em fração de página (1,5 = entre a 1 e a 2). */
  aoMover: (pos: number) => void
  aoTrocar: (pagina: number) => void
}

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Páginas que deslizam com a rolagem do próprio navegador (scroll-snap). Aqui só se acompanha onde o dedo está. */
export function useCarrossel(opcoes: Opcoes) {
  const caixa = useRef<HTMLDivElement>(null)
  const atual = useRef(opcoes)
  atual.current = opcoes
  const pedido = useRef(0)

  const alinhar = () => {
    const c = caixa.current
    // O navegador ainda avisa uma mudança de tamanho quando a tela já saiu.
    if (!c) return
    c.scrollLeft = atual.current.pagina * c.clientWidth
    atual.current.aoMover(atual.current.pagina)
  }
  useLayoutEffect(() => {
    alinhar()
    const olho = new ResizeObserver(alinhar)
    olho.observe(caixa.current!)
    return () => {
      olho.disconnect()
      cancelAnimationFrame(pedido.current)
    }
  }, [opcoes.total])

  const aoRolar = () => {
    if (pedido.current) return
    pedido.current = requestAnimationFrame(() => {
      pedido.current = 0
      const c = caixa.current
      if (!c) return
      const { total, pagina, aoMover, aoTrocar } = atual.current
      const pos = c.scrollLeft / c.clientWidth
      aoMover(pos)
      const nova = Math.round(pos)
      if (nova !== pagina && nova >= 0 && nova < total) aoTrocar(nova)
    })
  }
  const irParaPagina = (i: number) => {
    const c = caixa.current!
    c.scrollTo({ left: i * c.clientWidth, behavior: semMovimento() ? 'instant' : 'smooth' })
  }
  return { caixa, aoRolar, irParaPagina }
}

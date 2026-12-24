import type { ComponentChildren } from 'preact'
import { IconeAnterior, IconeProximo } from './Icones.tsx'

interface Props {
  nomes: string[]
  pagina: number
  aoIr: (pagina: number) => void
  children?: ComponentChildren
}

/** Pontos de um carrossel: dizem onde você está e também levam até lá. No computador, com setas. */
export function Pontos({ nomes, pagina, aoIr, children }: Props) {
  return (
    <div class="pontos">
      <button type="button" class="redondo so-largo" aria-label="Spot anterior" disabled={pagina === 0} onClick={() => aoIr(pagina - 1)}>
        <IconeAnterior />
      </button>
      {nomes.map((nome, i) => (
        <button key={nome} type="button" class="ponto" aria-label={nome} aria-current={i === pagina} onClick={() => aoIr(i)}>
          <i />
        </button>
      ))}
      <button type="button" class="redondo so-largo" aria-label="Próximo spot" disabled={pagina === nomes.length - 1} onClick={() => aoIr(pagina + 1)}>
        <IconeProximo />
      </button>
      {children}
    </div>
  )
}

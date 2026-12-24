import type { ComponentChildren } from 'preact'
import { IconeAnterior } from './Icones.tsx'

export function Topo({ titulo, voltar, children }: { titulo: string; voltar?: string; children?: ComponentChildren }) {
  return (
    <header class="topo">
      {voltar && (
        <a class="voltar" href={voltar} aria-label="Voltar">
          <IconeAnterior />
        </a>
      )}
      <h1>{titulo}</h1>
      {children}
    </header>
  )
}

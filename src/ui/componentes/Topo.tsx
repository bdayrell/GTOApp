import type { ComponentChildren } from 'preact'

export function Topo({ titulo, voltar = '#/', children }: { titulo: string; voltar?: string; children?: ComponentChildren }) {
  return (
    <header class="topo">
      <a class="voltar" href={voltar} aria-label="Voltar">
        ←
      </a>
      <h1>{titulo}</h1>
      {children}
    </header>
  )
}

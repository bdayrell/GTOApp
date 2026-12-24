import { IconeAnterior } from './Icones.tsx'

export function Topo({ titulo, voltar }: { titulo: string; voltar?: string }) {
  return (
    <header class="topo">
      {voltar && (
        <a class="voltar" href={voltar} aria-label="Voltar">
          <IconeAnterior />
        </a>
      )}
      <h1>{titulo}</h1>
    </header>
  )
}

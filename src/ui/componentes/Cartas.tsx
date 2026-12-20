import type { Carta, Naipe } from '../../domain/maos.ts'

// O \uFE0E pede o símbolo como texto; sem ele o Android desenha um emoji.
const SIMBOLO: Record<Naipe, string> = { s: '♠\uFE0E', h: '♥\uFE0E', d: '♦\uFE0E', c: '♣\uFE0E' }
const NOME: Record<Naipe, string> = { s: 'espadas', h: 'copas', d: 'ouros', c: 'paus' }

export function Cartas({ cartas, pequenas = false }: { cartas: readonly [Carta, Carta]; pequenas?: boolean }) {
  return (
    <div class={`cartas ${pequenas ? 'pequenas' : ''}`}>
      {cartas.map((c) => {
        const naipe = c[1] as Naipe
        return (
          <span key={c} class={`carta naipe-${naipe}`} role="img" aria-label={`${c[0]} de ${NOME[naipe]}`}>
            <b>{c[0]}</b>
            <i>{SIMBOLO[naipe]}</i>
          </span>
        )
      })}
    </div>
  )
}

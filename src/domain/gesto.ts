import type { IdAcao } from './spot.ts'

/** Quanto as cartas precisam andar para responder. Soltar antes cancela. */
export const LIMITE_DO_ARRASTO_PX = 120

export interface Arrasto {
  /** A ação daquela direção; null quando a direção não tem ação neste spot. */
  acao: IdAcao | null
  distancia: number
  /** Soltar agora responde a mão. */
  responde: boolean
}

function direcao(dx: number, dy: number): IdAcao | null {
  if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 'raise' : null
  return dx < 0 ? 'fold' : 'call'
}

/** Arrastar as cartas: ← fold, → call, ↑ raise. All-in não tem gesto, só botão. */
export function lerArrasto(dx: number, dy: number, acoes: readonly IdAcao[]): Arrasto {
  const apontada = direcao(dx, dy)
  const acao = apontada && acoes.includes(apontada) ? apontada : null
  const distancia = Math.max(Math.abs(dx), Math.abs(dy))
  return { acao, distancia, responde: acao !== null && distancia > LIMITE_DO_ARRASTO_PX }
}

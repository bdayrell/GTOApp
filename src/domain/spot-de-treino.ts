import { niveisDeBorda, type Niveis } from './borda.ts'
import type { Config } from './config.ts'
import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import { limiaresDoSpot, simplificar, simplificarGrade } from './simplificacao.ts'
import type { Grade, Spot } from './spot.ts'

/** Spot pronto para treinar: `grade` é o arquivo, `simples` é o que o app treina e mostra. */
export interface SpotDeTreino extends Spot {
  simples: Grade
  niveis: Niveis
}

export function prepararSpot(spot: Spot, config: Pick<Config, 'simplify'>): SpotDeTreino {
  const limiares = limiaresDoSpot(spot, config.simplify)
  const simples = simplificarGrade(spot.grade, limiares)
  if (!spot.chegada) return { ...spot, simples, niveis: niveisDeBorda(simples) }

  // A frequência com que você chega é simplificada como o range do spot de onde ela vem.
  const chegada = Object.fromEntries(
    TODAS_AS_MAOS.map((m) => [m, simplificar({ fold: 1 - spot.chegada![m]!, raise: spot.chegada![m]! }, limiares).raise!]),
  )
  return { ...spot, chegada, simples, niveis: niveisDeBorda(simples, (m) => chegada[m]! > 0) }
}

/** De 0 (você nunca chega com a mão) a 1. Spot sem `reach` recebe qualquer mão. */
export const chegadaDe = (spot: Pick<SpotDeTreino, 'chegada'>, mao: Mao): number => spot.chegada?.[mao] ?? 1

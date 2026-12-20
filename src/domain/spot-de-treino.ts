import { niveisDeBorda, type Niveis } from './borda.ts'
import type { Config } from './config.ts'
import { limiaresDoSpot, simplificarGrade } from './simplificacao.ts'
import type { Grade, Spot } from './spot.ts'

/** Spot pronto para treinar: `grade` é o arquivo, `simples` é o que o app treina e mostra. */
export interface SpotDeTreino extends Spot {
  simples: Grade
  niveis: Niveis
}

export function prepararSpot(spot: Spot, config: Pick<Config, 'simplify'>): SpotDeTreino {
  const simples = simplificarGrade(spot.grade, limiaresDoSpot(spot, config.simplify))
  return { ...spot, simples, niveis: niveisDeBorda(simples) }
}

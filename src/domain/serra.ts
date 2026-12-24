import { TAMANHO, maoNaCelula } from './maos.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/**
 * Perfil da serra: uma crista por linha da grade, 13 pontos por crista.
 * A altura (0 a 1) é o quanto o range joga aquela mão; com vários spots, a média.
 */
export function perfilDaSerra(spots: Pick<SpotDeTreino, 'simples'>[]): number[][] {
  const cadaUm = Array.from({ length: TAMANHO }, (_, i) => i)
  return cadaUm.map((linha) =>
    cadaUm.map((coluna) => {
      const mao = maoNaCelula(linha, coluna)
      const soma = spots.reduce((s, spot) => s + 1 - (spot.simples[mao]!.fold ?? 0), 0)
      return spots.length ? soma / spots.length : 0
    }),
  )
}

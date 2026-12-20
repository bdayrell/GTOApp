import { describe, expect, test } from 'vitest'
import { TODAS_AS_MAOS, combosDaMao, maoNaCelula, celulaDaMao, numeroDeCombos } from '../../src/domain/maos.ts'

describe('grade 13x13', () => {
  test('são 169 classes de mão e 1326 combos', () => {
    expect(new Set(TODAS_AS_MAOS).size).toBe(169)
    expect(TODAS_AS_MAOS.reduce((s, m) => s + numeroDeCombos(m), 0)).toBe(1326)
  })
  test('par tem 6 combos, suited 4, offsuit 12', () => {
    expect(combosDaMao('77')).toHaveLength(6)
    expect(combosDaMao('A5s')).toHaveLength(4)
    expect(combosDaMao('A5o')).toHaveLength(12)
  })
  test('os combos de todas as mãos são 1326 pares de cartas diferentes', () => {
    const todos = TODAS_AS_MAOS.flatMap((m) => combosDaMao(m).map((c) => [...c].sort().join('')))
    expect(new Set(todos).size).toBe(1326)
  })
  test('AA no canto de cima, AKs à direita (suited), AKo embaixo (offsuit), 22 no fim', () => {
    expect(maoNaCelula(0, 0)).toBe('AA')
    expect(maoNaCelula(0, 1)).toBe('AKs')
    expect(maoNaCelula(1, 0)).toBe('AKo')
    expect(maoNaCelula(12, 12)).toBe('22')
  })
  test('toda mão volta para a própria célula', () => {
    for (const m of TODAS_AS_MAOS) {
      const { linha, coluna } = celulaDaMao(m)
      expect(maoNaCelula(linha, coluna)).toBe(m)
    }
  })
})

import { describe, expect, test } from 'vitest'
import { familiaDaMao, maosDaFamilia } from '../../src/domain/familias.ts'
import { TODAS_AS_MAOS } from '../../src/domain/maos.ts'

describe('família de mãos', () => {
  test.each([
    ['AA', 'pares altos'], ['JJ', 'pares altos'], ['TT', 'pares médios'], ['77', 'pares médios'],
    ['66', 'pares baixos'], ['22', 'pares baixos'],
    ['AKs', 'Ax suited'], ['A7o', 'Ax offsuit'],
    ['KQo', 'broadways offsuit'], ['JTs', 'broadways suited'],
    ['K9s', 'Kx suited'], ['K2o', 'Kx offsuit'],
    ['T9s', 'conectores suited'], ['97s', 'conectores suited'], ['J9s', 'conectores suited'],
    ['Q9s', 'Qx e Jx suited'], ['J8s', 'Qx e Jx suited'], ['J9o', 'Qx e Jx offsuit'],
    ['T7s', 'suited baixas'], ['T9o', 'offsuit baixas'], ['72o', 'offsuit baixas'],
  ])('%s é de "%s"', (mao, familia) => expect(familiaDaMao(mao)).toBe(familia))

  test('cada uma das 169 mãos está em uma família só, e nenhuma família mistura suited com offsuit', () => {
    const familias = [...new Set(TODAS_AS_MAOS.map(familiaDaMao))]
    expect(familias).toHaveLength(14)
    expect(familias.flatMap(maosDaFamilia)).toHaveLength(169)
    for (const f of familias) expect(new Set(maosDaFamilia(f).map((m) => m[2])).size).toBe(1)
  })
  test('broadways offsuit: KQo, KJo, QJo, KTo, QTo e JTo', () =>
    expect(maosDaFamilia('broadways offsuit')).toEqual(['KQo', 'KJo', 'QJo', 'KTo', 'QTo', 'JTo']))
})

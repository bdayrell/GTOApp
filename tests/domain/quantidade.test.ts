import { expect, test } from 'vitest'
import { MAOS_DO_TREINO, opcaoMaisPerto } from '../../src/domain/quantidade.ts'

test('o número que você já usava vira a opção mais perto: 25 vira 30, 300 vira 100', () => {
  expect([5, 25, 30, 60, 300, 3000].map(opcaoMaisPerto)).toEqual([10, 30, 30, 50, 100, 100])
})

test('treinar até parar continua até parar, e nunca nasce de um número pequeno', () => {
  expect(opcaoMaisPerto(0)).toBe(0)
  expect(opcaoMaisPerto(1)).toBe(10)
  expect(MAOS_DO_TREINO.at(-1)).toBe(0)
})

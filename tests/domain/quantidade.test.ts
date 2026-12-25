import { expect, test } from 'vitest'
import { casaDe, MAOS_DO_DESAFIO_A_ESCOLHER, MAOS_DO_ESTUDO } from '../../src/domain/quantidade.ts'

test('mãos do estudo: de 5 em 5 no começo, de 500 em 500 no fim, e Livre por último', () => {
  expect(MAOS_DO_ESTUDO.slice(0, 3)).toEqual([5, 10, 15])
  expect(MAOS_DO_ESTUDO.slice(-3)).toEqual([2500, 3000, 0])
})
test('mãos do desafio: de 20, o mínimo para a mira, a 300', () => {
  expect(MAOS_DO_DESAFIO_A_ESCOLHER[0]).toBe(20)
  expect(MAOS_DO_DESAFIO_A_ESCOLHER.at(-1)).toBe(300)
  expect(MAOS_DO_DESAFIO_A_ESCOLHER).toContain(30)
})
test('número que não está na barra cai na posição mais próxima', () => expect(MAOS_DO_ESTUDO[casaDe(MAOS_DO_ESTUDO, 26)]).toBe(25))

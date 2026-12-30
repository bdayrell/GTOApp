import { expect, test } from 'vitest'
import { spotsMarcados } from '../../src/domain/selecao.ts'

const btn = { id: 'btn' }
const utg = { id: 'utg' }
const bb = { id: 'bb' }

test('valem os spots marcados, na ordem de aprender', () => {
  expect(spotsMarcados([btn, utg, bb], ['bb', 'btn'])).toEqual([btn, bb])
})

test('quem nunca escolheu treina todos os abertos', () => {
  expect(spotsMarcados([btn, utg], null)).toEqual([btn, utg])
})

test('spot marcado que está fechado, ou que saiu do app, não entra; se só havia ele, valem todos', () => {
  expect(spotsMarcados([btn, utg], ['utg', 'bb'])).toEqual([utg])
  expect(spotsMarcados([btn, utg], ['bb'])).toEqual([btn, utg])
})

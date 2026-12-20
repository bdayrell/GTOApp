import { describe, expect, test } from 'vitest'
import { lerRange } from '../../src/domain/notacao.ts'

const maos = (texto: string) => [...lerRange(texto).keys()]
const ordenadas = (texto: string) => maos(texto).sort()

describe('pares', () => {
  test('77 é só o par de setes', () => expect(maos('77')).toEqual(['77']))
  test('QQ+ é QQ, KK e AA', () => expect(ordenadas('QQ+')).toEqual(['AA', 'KK', 'QQ']))
  test('22+ são os 13 pares', () => expect(maos('22+')).toHaveLength(13))
  test('99-55 é 99, 88, 77, 66 e 55', () =>
    expect(ordenadas('99-55')).toEqual(['55', '66', '77', '88', '99']))
})

describe('suited e offsuit', () => {
  test('AKs é uma mão; AKo é outra', () => {
    expect(maos('AKs')).toEqual(['AKs'])
    expect(maos('AKo')).toEqual(['AKo'])
  })
  test('AK é AKs e AKo', () => expect(ordenadas('AK')).toEqual(['AKo', 'AKs']))
  test('A2s+ gera 12 mãos, de A2s até AKs', () => {
    expect(maos('A2s+')).toHaveLength(12)
    expect(maos('A2s+')).toEqual(expect.arrayContaining(['A2s', 'AKs']))
  })
  test('KTo+ é KTo, KJo e KQo, e não inclui KK', () =>
    expect(ordenadas('KTo+')).toEqual(['KJo', 'KQo', 'KTo']))
  test('AQs-A6s são 7 mãos, de AQs até A6s, sem AKs nem A5s', () =>
    expect(ordenadas('AQs-A6s')).toEqual(['A6s', 'A7s', 'A8s', 'A9s', 'AJs', 'AQs', 'ATs']))
  test('intervalo escrito ao contrário vale igual: A6s-AQs', () =>
    expect(ordenadas('A6s-AQs')).toEqual(ordenadas('AQs-A6s')))
})

describe('frequência', () => {
  test('A5s sem número é 100%', () => expect(lerRange('A5s').get('A5s')).toBe(1))
  test('A5s:0.5 é 50%', () => expect(lerRange('A5s:0.5').get('A5s')).toBe(0.5))
  test('K4s-K2s:0.5 dá 50% para K4s, K3s e K2s', () =>
    expect([...lerRange('K4s-K2s:0.5')].sort()).toEqual([['K2s', 0.5], ['K3s', 0.5], ['K4s', 0.5]]))
  test('A5s:1.2 dá erro: frequência vai de 0 a 1', () =>
    expect(() => lerRange('A5s:1.2')).toThrow(/0 a 1/))
})

describe('texto', () => {
  test('espaços são ignorados', () =>
    expect(ordenadas(' QQ + ,  A K s ')).toEqual(['AA', 'AKs', 'KK', 'QQ']))
  test('texto vazio é um range sem mãos', () => expect(maos('')).toEqual([]))
})

describe('notação inválida dá erro com a posição', () => {
  test('A10s: avisa a posição e que o dez é T', () => {
    expect(() => lerRange('QQ+, A10s')).toThrow(/posição 6.*"A10s"/)
    expect(() => lerRange('A10s')).toThrow(/T para o dez/)
  })
  test.each(['AKx', 'QQ-', 'QQs', 'aks', 'A', 'AKs+-A2s', 'A5s:', 'A5s:abc', '1Ks'])('%s é inválido', (t) =>
    expect(() => lerRange(t)).toThrow(/posição 1/))
  test('KAs é inválido: a carta alta vem primeiro (AKs)', () =>
    expect(() => lerRange('KAs')).toThrow(/AKs/))
  test('AJ+ é ambíguo: pede AJs+ ou AJo+', () =>
    expect(() => lerRange('AJ+')).toThrow(/AJs\+.*AJo\+/))
  test('AQs-A6o mistura suited com offsuit e é inválido', () =>
    expect(() => lerRange('AQs-A6o')).toThrow(/intervalo/))
  test('AQs-K6s muda a carta alta no meio e é inválido', () =>
    expect(() => lerRange('AQs-K6s')).toThrow(/intervalo/))
  test('vírgula sobrando é erro', () => expect(() => lerRange('AA,,KK')).toThrow(/posição 4/))
  test('mesma mão duas vezes na mesma ação é erro: "AK, AKs"', () =>
    expect(() => lerRange('AK, AKs')).toThrow(/AKs.*duas vezes/))
})

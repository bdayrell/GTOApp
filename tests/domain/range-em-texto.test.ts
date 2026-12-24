import { describe, expect, test } from 'vitest'
import { larguraDoRange, rangeEmTexto } from '../../src/domain/range-em-texto.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

describe('quanto do baralho o range joga', () => {
  test('todos os pares são 78 dos 1326 combos: 5,9%', () => expect(larguraDoRange(btnOpen('22+'))).toBeCloseTo(78 / 1326))
  test('offsuit pesa 12 combos e suited pesa 4', () => {
    expect(larguraDoRange(btnOpen('AKo'))).toBeCloseTo(12 / 1326)
    expect(larguraDoRange(btnOpen('AKs'))).toBeCloseTo(4 / 1326)
  })
  test('KQs em 50% vale metade: 2 combos', () => expect(larguraDoRange(btnOpen('KQs:0.5'))).toBeCloseTo(2 / 1326))
  test('call e 3bet somam', () =>
    expect(larguraDoRange(bbVsUtg({ raise: 'AA', call: 'KK' }))).toBeCloseTo(12 / 1326))
})

describe('range em texto', () => {
  const open = (range: string) => rangeEmTexto(btnOpen(range).simples, 'raise')
  test('AA, KK e QQ viram QQ+', () => expect(open('AA, KK, QQ')).toBe('QQ+'))
  test('JJ até 22 vira JJ-22', () => expect(open('JJ-22')).toBe('JJ-22'))
  test('só AA continua AA, e AKs continua AKs', () => expect(open('AA, AKs')).toBe('AA, AKs'))
  test('KTs, KJs e KQs viram KTs+; AQs até A6s fica AQs-A6s', () => expect(open('KTs+, AQs-A6s')).toBe('AQs-A6s, KTs+'))
  test('buraco na sequência separa: A5s sem A6s', () => expect(open('A8s+, A5s-A2s')).toBe('A8s+, A5s-A2s'))
  test('pares primeiro, depois suited, depois offsuit', () => expect(open('AKo, AKs, 22+')).toBe('22+, AKs, AKo'))
  test('mão mista diz quanto: KQs em 30%', () => {
    const bb = bbVsUtg({ raise: 'QQ+, KQs:0.3', call: 'KJs-K9s, KQs:0.7' }).simples
    expect(rangeEmTexto(bb, 'raise')).toBe('QQ+, KQs (30%)')
    expect(rangeEmTexto(bb, 'call')).toBe('KQs (70%), KJs-K9s')
  })
  test('mistas vizinhas com a mesma frequência ficam juntas: K4s-K2s (50%)', () =>
    expect(open('K5s+, K4s-K2s:0.5')).toBe('K5s+, K4s-K2s (50%)'))
  test('ação que o range não usa fica vazia', () => expect(rangeEmTexto(btnOpen('AA').simples, 'call')).toBe(''))
})

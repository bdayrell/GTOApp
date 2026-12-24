import { describe, expect, test } from 'vitest'
import { linhaDaFamilia, linhaDaMao } from '../../src/domain/linha-da-mao.ts'

describe('linha da mão', () => {
  test('A7o: de ATo a A4o', () =>
    expect(linhaDaMao('A7o')).toEqual(['ATo', 'A9o', 'A8o', 'A7o', 'A6o', 'A5o', 'A4o']))
  test('na ponta a janela encosta e continua com 7: AKs vai até A8s, A2s começa em A8s', () => {
    expect(linhaDaMao('AKs')).toEqual(['AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s'])
    expect(linhaDaMao('A2s')).toEqual(['A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s'])
  })
  test('carta alta baixa tem menos vizinhas: 54s mostra 54s, 53s e 52s', () => {
    expect(linhaDaMao('54s')).toEqual(['54s', '53s', '52s'])
    expect(linhaDaMao('32o')).toEqual(['32o'])
  })
  test('par mostra os pares vizinhos: 88 vai de JJ a 55', () =>
    expect(linhaDaMao('88')).toEqual(['JJ', 'TT', '99', '88', '77', '66', '55']))
})

describe('linha de um leak', () => {
  test('conectores: 87s mostra os conectores vizinhos, não os kickers', () =>
    expect(linhaDaFamilia('87s')).toEqual(['T9s', '98s', '87s', '76s', '65s', '54s', '43s']))
  test('com um buraco: 86s mostra só mãos com um buraco', () =>
    expect(linhaDaFamilia('86s')).toEqual(['J9s', 'T8s', '97s', '86s', '75s', '64s', '53s']))
  test('broadways: QJo mostra as seis broadways offsuit', () =>
    expect(linhaDaFamilia('QJo')).toEqual(['KQo', 'KJo', 'QJo', 'KTo', 'QTo', 'JTo']))
  test('nas outras famílias é a linha da mão', () => expect(linhaDaFamilia('A7o')).toEqual(linhaDaMao('A7o')))
})

import { describe, expect, test } from 'vitest'
import { decidir, type Decisao } from '../../src/domain/pontuacao.ts'
import { direcaoDoErro, maosParaEstudar, placar } from '../../src/domain/relatorio.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A2s, KQs' })
const btn = btnOpen('22+, A2s+, KTo+')

const jogar = (spot: SpotDeTreino, ...maos: [string, IdAcao, number?][]): Decisao[] =>
  maos.map(([mao, acao, ms = 2000], i) => decidir(spot, mao, acao, { ms, em: i, limiteLento: 5 }))

describe('direção do erro', () => {
  test('fold com mão de call ou de 3bet é tight', () => {
    expect(direcaoDoErro('fold', 'call')).toBe('tight')
    expect(direcaoDoErro('fold', 'raise')).toBe('tight')
  })
  test('call ou 3bet com mão de fold é loose', () => {
    expect(direcaoDoErro('call', 'fold')).toBe('loose')
    expect(direcaoDoErro('raise', 'fold')).toBe('loose')
  })
  test('call com mão de 3bet é passive', () => expect(direcaoDoErro('call', 'raise')).toBe('passive'))
  test('3bet com mão de call é aggressive', () => expect(direcaoDoErro('raise', 'call')).toBe('aggressive'))
})

describe('placar', () => {
  test('3 acertos em 4 mãos: 75%', () => {
    const r = placar(
      jogar(bb, ['AA', 'raise', 1000], ['JJ', 'call', 2000], ['72o', 'fold', 3000], ['KK', 'fold', 2000]),
    )
    expect(r).toMatchObject({ maos: 4, acertos: 3, erros: 1 })
    expect(r.parcelaDeAcertos).toBe(0.75)
  })
  test('erros grosseiros são contados à parte: 3bet com 72o é grosseiro, fold com JJ é marginal', () => {
    const r = placar(jogar(bb, ['72o', 'raise'], ['JJ', 'fold']))
    expect(r).toMatchObject({ erros: 2, errosGrosseiros: 1 })
  })
  test('sessão sem mãos não quebra', () =>
    expect(placar([])).toMatchObject({ maos: 0, parcelaDeAcertos: 0 }))
})

describe('mãos para estudar', () => {
  test('erros grosseiros primeiro, depois marginais, depois acertos lentos', () => {
    const r = maosParaEstudar(
      jogar(bb, ['TT', 'call', 8000], ['JJ', 'fold'], ['AA', 'raise', 1000], ['72o', 'raise']),
    )
    expect(r.map((e) => [e.mao, e.motivo])).toEqual([['72o', 'grosseiro'], ['JJ', 'marginal'], ['TT', 'lento']])
  })
  test('ação aceita que não é a principal entra depois dos erros, sem contar como erro', () => {
    const misto = bbVsUtg({ raise: 'QQ+,AKs:0.3', call: 'JJ-22,AKs:0.7' })
    const r = maosParaEstudar(jogar(misto, ['TT', 'call', 8000], ['AKs', 'raise'], ['JJ', 'fold']))
    expect(r.map((e) => [e.mao, e.motivo, e.erros])).toEqual([['JJ', 'marginal', 1], ['AKs', 'aceita', 0], ['TT', 'lento', 0]])
  })
  test('a mesma mão errada duas vezes é uma linha só, com a contagem', () => {
    const r = maosParaEstudar(jogar(bb, ['QQ', 'fold'], ['QQ', 'call'], ['QQ', 'raise', 9000]))
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ mao: 'QQ', motivo: 'marginal', erros: 2, vezes: 3, acoesErradas: ['fold', 'call'] })
  })
  test('a mesma mão errada em dois spots são duas linhas', () => {
    const r = maosParaEstudar([...jogar(bb, ['AA', 'fold']), ...jogar(btn, ['AA', 'fold'])])
    expect(r).toHaveLength(2)
  })
})

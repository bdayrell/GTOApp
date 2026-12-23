import { describe, expect, test } from 'vitest'
import { decidir, type Decisao } from '../../src/domain/pontuacao.ts'
import { direcaoDoErro, relatorioDaSessao } from '../../src/domain/relatorio.ts'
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
  test('3 acertos em 4 mãos: 75%, com o tempo médio', () => {
    const r = relatorioDaSessao(
      jogar(bb, ['AA', 'raise', 1000], ['JJ', 'call', 2000], ['72o', 'fold', 3000], ['KK', 'fold', 2000]),
      [bb],
    )
    expect(r).toMatchObject({ maos: 4, acertos: 3, erros: 1, tempoMedioMs: 2000 })
    expect(r.parcelaDeAcertos).toBe(0.75)
  })
  test('erros grosseiros são contados à parte: 3bet com 72o é grosseiro, fold com JJ é marginal', () => {
    const r = relatorioDaSessao(jogar(bb, ['72o', 'raise'], ['JJ', 'fold']), [bb])
    expect(r).toMatchObject({ erros: 2, errosGrosseiros: 1 })
  })
  test('sessão sem mãos não quebra', () =>
    expect(relatorioDaSessao([], [bb])).toMatchObject({ maos: 0, parcelaDeAcertos: 0, porSpot: [], estudar: [] }))
})

describe('direção do erro por spot', () => {
  test('sessão que folda tudo aparece como "tight", e folds certos não contam como erro', () => {
    const r = relatorioDaSessao(jogar(bb, ['AA', 'fold'], ['JJ', 'fold'], ['TT', 'fold'], ['72o', 'fold']), [bb])
    expect(r.porSpot[0]!.direcoes).toMatchObject([{ direcao: 'tight', quantidade: 3 }])
    expect(r.porSpot[0]!.frase).toBe('BB vs UTG: 3 de 3 erros foram tight (fold com mão de call)')
  })
  test('7 de 9 erros tight no BB vs UTG', () => {
    const tight = ['JJ', 'TT', '99', '88', '77', '66', '55'].map((m): [string, IdAcao] => [m, 'fold'])
    const r = relatorioDaSessao(jogar(bb, ...tight, ['72o', 'call'], ['AA', 'call']), [bb])
    expect(r.porSpot[0]!.frase).toBe('BB vs UTG: 7 de 9 erros foram tight (fold com mão de call)')
    expect(r.porSpot[0]!.direcoes.map((d) => [d.direcao, d.quantidade])).toEqual([
      ['tight', 7],
      ['loose', 1],
      ['passive', 1],
    ])
  })
  test('empate: a frase diz as duas direções', () => {
    const r = relatorioDaSessao(jogar(bb, ['JJ', 'fold'], ['72o', 'call']), [bb])
    expect(r.porSpot[0]!.frase).toBe(
      'BB vs UTG: 1 de 2 erros foi tight (fold com mão de call) e 1 foi loose (call com mão de fold)',
    )
  })
  test('um erro só fica no singular', () => {
    const r = relatorioDaSessao(jogar(btn, ['AA', 'fold']), [btn])
    expect(r.porSpot[0]!.frase).toBe('Open do BTN: o único erro foi tight (fold com mão de open)')
  })
  test('spot sem erros diz isso, e cada spot tem o próprio placar', () => {
    const r = relatorioDaSessao([...jogar(btn, ['AA', 'raise']), ...jogar(bb, ['AA', 'fold'])], [bb, btn])
    expect(r.porSpot.map((s) => [s.spot, s.maos, s.erros])).toEqual([['bb-vs-utg', 1, 1], ['btn-open', 1, 0]])
    expect(r.porSpot[1]!.frase).toBe('Open do BTN: nenhum erro')
  })
})

test('o relatório traz a tendência de cada spot: fold com AA e JJ no BB vs UTG é tight', () => {
  const r = relatorioDaSessao(jogar(bb, ['AA', 'fold'], ['JJ', 'fold'], ['72o', 'fold']), [bb])
  expect(r.porSpot[0]!.tendencia).toMatchObject({ lado: 'tight', tight: { erros: 2, maos: 2 } })
})

describe('mãos para estudar', () => {
  test('erros grosseiros primeiro, depois marginais, depois acertos lentos', () => {
    const r = relatorioDaSessao(
      jogar(bb, ['TT', 'call', 8000], ['JJ', 'fold'], ['AA', 'raise', 1000], ['72o', 'raise']),
      [bb],
    )
    expect(r.estudar.map((e) => [e.mao, e.motivo])).toEqual([['72o', 'grosseiro'], ['JJ', 'marginal'], ['TT', 'lento']])
  })
  test('a mesma mão errada duas vezes é uma linha só, com a contagem', () => {
    const r = relatorioDaSessao(jogar(bb, ['QQ', 'fold'], ['QQ', 'call'], ['QQ', 'raise', 9000]), [bb])
    expect(r.estudar).toHaveLength(1)
    expect(r.estudar[0]).toMatchObject({ mao: 'QQ', motivo: 'marginal', erros: 2, vezes: 3, acoesErradas: ['fold', 'call'] })
  })
  test('a mesma mão errada em dois spots são duas linhas', () => {
    const r = relatorioDaSessao([...jogar(bb, ['AA', 'fold']), ...jogar(btn, ['AA', 'fold'])], [bb, btn])
    expect(r.estudar).toHaveLength(2)
  })
})

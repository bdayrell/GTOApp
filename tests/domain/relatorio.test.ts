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
  test('fold com mão de call ou de 3bet é apertado', () => {
    expect(direcaoDoErro('fold', 'call')).toBe('apertado')
    expect(direcaoDoErro('fold', 'raise')).toBe('apertado')
  })
  test('call ou 3bet com mão de fold é solto', () => {
    expect(direcaoDoErro('call', 'fold')).toBe('solto')
    expect(direcaoDoErro('raise', 'fold')).toBe('solto')
  })
  test('call com mão de 3bet é passivo', () => expect(direcaoDoErro('call', 'raise')).toBe('passivo'))
  test('3bet com mão de call é agressivo', () => expect(direcaoDoErro('raise', 'call')).toBe('agressivo'))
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
  test('erros graves são contados à parte: 3bet com 72o é grave, fold com KK é de borda', () => {
    const r = relatorioDaSessao(jogar(bb, ['72o', 'raise'], ['KK', 'fold']), [bb])
    expect(r).toMatchObject({ erros: 2, errosGraves: 1 })
  })
  test('sessão sem mãos não quebra', () =>
    expect(relatorioDaSessao([], [bb])).toMatchObject({ maos: 0, parcelaDeAcertos: 0, porSpot: [], estudar: [] }))
})

describe('direção do erro por spot', () => {
  test('sessão que folda tudo aparece como "apertado", e folds certos não contam como erro', () => {
    const r = relatorioDaSessao(jogar(bb, ['AA', 'fold'], ['JJ', 'fold'], ['TT', 'fold'], ['72o', 'fold']), [bb])
    expect(r.porSpot[0]!.direcoes).toMatchObject([{ direcao: 'apertado', quantidade: 3 }])
    expect(r.porSpot[0]!.frase).toBe('BB vs UTG: 3 de 3 erros foram apertados (fold com mão de call)')
  })
  test('7 de 9 erros apertados no BB vs UTG', () => {
    const apertados = ['JJ', 'TT', '99', '88', '77', '66', '55'].map((m): [string, IdAcao] => [m, 'fold'])
    const r = relatorioDaSessao(jogar(bb, ...apertados, ['72o', 'call'], ['AA', 'call']), [bb])
    expect(r.porSpot[0]!.frase).toBe('BB vs UTG: 7 de 9 erros foram apertados (fold com mão de call)')
    expect(r.porSpot[0]!.direcoes.map((d) => [d.direcao, d.quantidade])).toEqual([
      ['apertado', 7],
      ['solto', 1],
      ['passivo', 1],
    ])
  })
  test('empate: a frase diz as duas direções', () => {
    const r = relatorioDaSessao(jogar(bb, ['JJ', 'fold'], ['72o', 'call']), [bb])
    expect(r.porSpot[0]!.frase).toBe(
      'BB vs UTG: 1 de 2 erros foi apertado (fold com mão de call) e 1 foi solto (call com mão de fold)',
    )
  })
  test('um erro só fica no singular', () => {
    const r = relatorioDaSessao(jogar(btn, ['AA', 'fold']), [btn])
    expect(r.porSpot[0]!.frase).toBe('Open do BTN: o único erro foi apertado (fold com mão de open)')
  })
  test('spot sem erros diz isso, e cada spot tem o próprio placar', () => {
    const r = relatorioDaSessao([...jogar(btn, ['AA', 'raise']), ...jogar(bb, ['AA', 'fold'])], [bb, btn])
    expect(r.porSpot.map((s) => [s.spot, s.maos, s.erros])).toEqual([['bb-vs-utg', 1, 1], ['btn-open', 1, 0]])
    expect(r.porSpot[1]!.frase).toBe('Open do BTN: nenhum erro')
  })
})

describe('mãos para estudar', () => {
  test('erros graves primeiro, depois erros de borda, depois acertos lentos', () => {
    const r = relatorioDaSessao(
      jogar(bb, ['JJ', 'call', 8000], ['KK', 'fold'], ['AA', 'raise', 1000], ['72o', 'raise']),
      [bb],
    )
    expect(r.estudar.map((e) => [e.mao, e.motivo])).toEqual([['72o', 'grave'], ['KK', 'borda'], ['JJ', 'lento']])
  })
  test('a mesma mão errada duas vezes é uma linha só, com a contagem', () => {
    const r = relatorioDaSessao(jogar(bb, ['KK', 'fold'], ['KK', 'call'], ['KK', 'raise', 9000]), [bb])
    expect(r.estudar).toHaveLength(1)
    expect(r.estudar[0]).toMatchObject({ mao: 'KK', motivo: 'borda', erros: 2, vezes: 3, acoesErradas: ['fold', 'call'] })
  })
  test('a mesma mão errada em dois spots são duas linhas', () => {
    const r = relatorioDaSessao([...jogar(bb, ['AA', 'fold']), ...jogar(btn, ['AA', 'fold'])], [bb, btn])
    expect(r.estudar).toHaveLength(2)
  })
})

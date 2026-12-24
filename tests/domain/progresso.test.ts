import { describe, expect, test } from 'vitest'
import { decidir } from '../../src/domain/pontuacao.ts'
import { maosParaTreinar, porPeriodo, progressoDoSpot, type SessaoSalva } from '../../src/domain/progresso.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

const sessao = (id: string, inicio: number, ...maos: [SpotDeTreino, string, IdAcao][]): SessaoSalva => ({
  id,
  inicio,
  modo: 'desafio',
  decisoes: maos.map(([spot, mao, acao]) => decidir(spot, mao, acao, { ms: 1000, em: inicio, limiteLento: 5 })),
})

const historico = [
  sessao('b', 200, [bb, 'KK', 'raise'], [bb, 'JJ', 'fold'], [btn, 'AA', 'raise']),
  sessao('a', 100, [bb, 'KK', 'fold'], [bb, 'KK', 'fold']),
  sessao('c', 300, [btn, 'AA', 'raise']),
]

describe('progresso por spot', () => {
  const p = progressoDoSpot(historico, bb)
  test('soma as mãos de todas as sessões do spot', () =>
    expect(p.placar).toMatchObject({ maos: 4, acertos: 1, erros: 3 }))
  test('placar por sessão em ordem de data, só com sessões em que o spot apareceu', () =>
    expect(p.porSessao.map((s) => [s.id, s.maos, s.parcelaDeAcertos])).toEqual([['a', 2, 0], ['b', 2, 0.5]]))
  test('mapa de erros: KK errada 2 de 3 vezes (tight), JJ 1 de 1, AA nunca jogada no BB', () => {
    expect(p.porMao['KK']).toMatchObject({ vezes: 3, erros: 2, direcao: 'tight' })
    expect(p.porMao['JJ']).toMatchObject({ vezes: 1, erros: 1 })
    expect(p.porMao['AA']).toBeUndefined()
  })
  test('spot nunca treinado tem progresso vazio', () => {
    const vazio = progressoDoSpot([], bb)
    expect(vazio).toMatchObject({ porSessao: [], porMao: {}, maosDeOutraVersao: 0 })
    expect(vazio.placar.maos).toBe(0)
  })
})

test('range editado (versão 2): mãos jogadas na versão 1 não entram, mas são contadas à parte', () => {
  const bbNovo = bbVsUtg({ raise: 'QQ+' }, 'bb-vs-utg', 2)
  const p = progressoDoSpot([...historico, sessao('d', 400, [bbNovo, 'AA', 'raise'])], bbNovo)
  expect(p.placar.maos).toBe(1)
  expect(p.porSessao.map((s) => s.id)).toEqual(['d'])
  expect(p.maosDeOutraVersao).toBe(4)
})

describe('mapa de erros por direção', () => {
  test('a cor da mão é a direção mais comum: AA paga 2 vezes (passive) e foldada 1 vez (tight) é passive', () => {
    const p = progressoDoSpot([sessao('x', 1, [bb, 'AA', 'call'], [bb, 'AA', 'call'], [bb, 'AA', 'fold'])], bb)
    expect(p.porMao['AA']).toMatchObject({ erros: 3, direcao: 'passive' })
  })
  test('mão jogada sem erro não tem direção', () =>
    expect(progressoDoSpot([sessao('x', 1, [bb, 'AA', 'raise'])], bb).porMao['AA']!.direcao).toBeUndefined())
})

describe('período', () => {
  const DIA = 86_400_000
  const agora = 100 * DIA
  const sessoes = [sessao('velha', agora - 40 * DIA), sessao('mes', agora - 20 * DIA), sessao('semana', agora - 2 * DIA)]
  test('7 dias: só a sessão de 2 dias atrás', () =>
    expect(porPeriodo(sessoes, 7, agora).map((s) => s.id)).toEqual(['semana']))
  test('30 dias: a de 20 e a de 2 dias atrás', () =>
    expect(porPeriodo(sessoes, 30, agora).map((s) => s.id)).toEqual(['mes', 'semana']))
  test('tudo: as três', () => expect(porPeriodo(sessoes, null, agora)).toHaveLength(3))
})

describe('treinar estas mãos', () => {
  const lenta = (mao: string): SessaoSalva => ({
    id: 'lenta',
    inicio: 9,
    modo: 'desafio',
    decisoes: [decidir(bb, mao, 'call', { ms: 9000, em: 9, limiteLento: 5 })],
  })
  test('mais erradas primeiro, depois acertos lentos; acertos rápidos ficam de fora', () => {
    const sessoes = [
      sessao('x', 1, [bb, 'KK', 'fold'], [bb, 'KK', 'fold'], [bb, '22', 'fold'], [bb, 'AA', 'raise']),
      lenta('TT'),
    ]
    expect(maosParaTreinar(progressoDoSpot(sessoes, bb))).toEqual(['KK', '22', 'TT'])
  })
  test('no máximo 12 mãos', () => {
    const muitas = ['JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22', 'KK', 'QQ', 'AA', '72o']
    const p = progressoDoSpot([sessao('x', 1, ...muitas.map((m): [SpotDeTreino, string, IdAcao] => [bb, m, 'fold']))], bb)
    expect(maosParaTreinar(p)).toHaveLength(12)
  })
})

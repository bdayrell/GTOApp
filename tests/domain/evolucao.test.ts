import { describe, expect, test } from 'vitest'
import { antesEAgora, desafiosCompletos, evolucaoDoSpot, pontosDaMira } from '../../src/domain/evolucao.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('só o desafio conta na evolução', () => {
  const estudo = sessaoDe('estudo', 'e', 1, jogar(bb, ...vezes(10, 'JJ', 'fold')))
  const desafio = sessaoDe('desafio', 'd', 2, jogar(bb, ['AA', 'raise'], ['72o', 'fold']))

  test('10 folds errados com JJ num estudo não aparecem no placar, no mapa nem na mira', () => {
    const e = evolucaoDoSpot([estudo, desafio], bb)
    expect(e.progresso.placar).toMatchObject({ maos: 2, erros: 0 })
    expect(e.mapa['JJ']).toEqual({ forca: 0, errada: false })
    expect(e.mira).toMatchObject({ x: 0, erro: 0 })
  })
  test('só com estudos, a evolução está vazia', () => {
    const e = evolucaoDoSpot([estudo], bb)
    expect(e.progresso.placar.maos).toBe(0)
    expect([e.mira, e.antes, e.agora]).toEqual([null, null, null])
  })
})

describe('acerto por desafio', () => {
  test('desafio encerrado com 12 mãos conta no placar, mas a barra só aparece com as 30', () => {
    const inteiro = sessaoDe('desafio', 'inteiro', 1, jogar(btn, ...vezes(27, 'AA', 'raise'), ...vezes(3, 'KK', 'fold')))
    const pelaMetade = sessaoDe('desafio', 'metade', 2, jogar(btn, ...vezes(12, 'AA', 'raise')))
    const e = evolucaoDoSpot([inteiro, pelaMetade], btn)
    expect(e.progresso.placar.maos).toBe(42)
    expect(e.completos.map((s) => [s.id, s.parcelaDeAcertos])).toEqual([['inteiro', 0.9]])
  })
  test('desafio de 30 mãos dividido entre 2 spots está completo nos dois', () => {
    const misto = sessaoDe('desafio', 'm', 1, jogar(btn, ...vezes(15, 'AA', 'raise')), jogar(bb, ...vezes(15, 'AA', 'raise')))
    expect(evolucaoDoSpot([misto], btn).completos.map((s) => s.maos)).toEqual([15])
    expect(evolucaoDoSpot([misto], bb).completos.map((s) => s.maos)).toEqual([15])
  })
})

describe('antes e agora', () => {
  const d = (id: string, inicio: number) => sessaoDe('desafio', id, inicio, jogar(btn, ['AA', 'raise']))
  const ids = (l: { id: string }[]) => l.map((s) => s.id)
  test('4 desafios: os 2 primeiros são antes, os 2 últimos agora, mesmo fora de ordem', () => {
    const r = antesEAgora([d('c', 3), d('a', 1), d('d', 4), d('b', 2)])
    expect([ids(r.antes), ids(r.agora)]).toEqual([['a', 'b'], ['c', 'd']])
  })
  test('3 desafios: o do meio conta como agora; 1 desafio: só agora', () => {
    expect(ids(antesEAgora([d('a', 1), d('b', 2), d('c', 3)]).antes)).toEqual(['a'])
    expect(antesEAgora([d('a', 1)]).antes).toEqual([])
  })
  test('foldava tudo e parou: a mira de antes é tight, a de agora está no centro', () => {
    const e = evolucaoDoSpot(
      [sessaoDe('desafio', 'a', 1, jogar(btn, ['AA', 'fold'])), sessaoDe('desafio', 'b', 2, jogar(btn, ['AA', 'raise']))],
      btn,
    )
    expect([e.antes!.x, e.agora!.x]).toEqual([-1, 0])
  })
})

test('range editado (versão 2): a evolução ignora as mãos da versão 1 e diz quantas são', () => {
  const novo = bbVsUtg({ raise: 'QQ+' }, 'bb-vs-utg', 2)
  const e = evolucaoDoSpot([sessaoDe('desafio', 'a', 1, jogar(bb, ['AA', 'fold'], ['KK', 'fold'])), sessaoDe('desafio', 'b', 2, jogar(novo, ['AA', 'raise']))], novo)
  expect(e.progresso).toMatchObject({ placar: { maos: 1, erros: 0 }, maosDeOutraVersao: 2 })
  expect(e.mira).toMatchObject({ x: 0, erro: 0 })
  expect(e.antes).toBeNull()
})

test('acerto por desafio em todos os spots: só desafios de 30 mãos, em ordem de data, com os spots de cada um', () => {
  const soBtn = sessaoDe('desafio', 'btn', 2, jogar(btn, ...vezes(27, 'AA', 'raise'), ...vezes(3, 'AA', 'fold')))
  const misto = sessaoDe('desafio', 'misto', 1, jogar(btn, ...vezes(15, 'AA', 'raise')), jogar(bb, ...vezes(15, 'AA', 'raise')))
  const curto = sessaoDe('desafio', 'curto', 3, jogar(btn, ...vezes(29, 'AA', 'raise')))
  const estudo = sessaoDe('estudo', 'estudo', 4, jogar(btn, ...vezes(30, 'AA', 'raise')))
  expect(desafiosCompletos([soBtn, misto, curto, estudo], [bb, btn]).map((d) => [d.id, d.parcelaDeAcertos, d.spots])).toEqual([
    ['misto', 1, ['btn-open', 'bb-vs-utg']],
    ['btn', 0.9, ['btn-open']],
  ])
})

describe('que pontos a mira desenha', () => {
  /** Um desafio no BB: 15 folds, 5 mãos de 3bet (2 pagas) e 10 de call. */
  const noBB = (id: string, inicio: number) =>
    sessaoDe('desafio', id, inicio, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(2, 'AA', 'call'), ...vezes(3, 'AA', 'raise'), ...vezes(10, 'JJ', 'call')))
  const pontos = (n: number) => pontosDaMira(evolucaoDoSpot(Array.from({ length: n }, (_, i) => noBB(`${i}`, i)), bb))!
  test('1 desafio, 5 mãos de 3bet: um ponto só, na altura do centro', () =>
    expect(pontos(1)).toMatchObject({ antes: null, agora: { y: 0, faltaVertical: true } }))
  test('2 desafios, 10 mãos de 3bet no período mas 5 em cada metade: um ponto só, do período, já com passive', () =>
    expect(pontos(2)).toMatchObject({ antes: null, agora: { y: -0.4 } }))
  test('3 desafios: "antes" tem só 5 mãos de 3bet e não aparece', () =>
    expect(pontos(3)).toMatchObject({ antes: null, agora: { y: -0.4 } }))
  test('4 desafios: 10 de cada lado, aparecem os dois', () =>
    expect(pontos(4)).toMatchObject({ antes: { y: -0.4 }, agora: { y: -0.4 } }))
  test('sem mãos não há pontos', () => expect(pontosDaMira(evolucaoDoSpot([], bb))).toBeNull())
})

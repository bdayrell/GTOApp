import { describe, expect, test } from 'vitest'
import { evolucaoDoSpot, pontosDaMira, treinosMedidos } from '../../src/domain/evolucao.ts'
import { bbVsUtg, btnOpen, comRange, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('o que entra na evolução', () => {
  const treino = sessaoDe('desafio', 'd', 2, jogar(bb, ['AA', 'raise'], ['72o', 'fold']))
  test('10 folds errados com JJ no estudo, sem o range, contam como em qualquer treino', () => {
    const e = evolucaoDoSpot([sessaoDe('estudo', 'e', 1, jogar(bb, ...vezes(10, 'JJ', 'fold'))), treino], bb)
    expect(e.progresso.placar).toMatchObject({ maos: 12, erros: 10 })
    expect(e.mapa['JJ']!.direcao).toBe('tight')
  })
  test('os mesmos folds com o range aberto não aparecem no placar, no mapa nem na mira', () => {
    const e = evolucaoDoSpot([sessaoDe('estudo', 'e', 1, comRange(jogar(bb, ...vezes(10, 'JJ', 'fold')))), treino], bb)
    expect(e.progresso.placar).toMatchObject({ maos: 2, erros: 0 })
    expect(e.mapa['JJ']).toEqual({ forca: 0 })
    expect(e.mira).toMatchObject({ x: 0, erro: 0 })
  })
  test('num reforço, eles pintam o mapa, mas não mexem na mira nem no acerto', () => {
    const reforco = { ...sessaoDe('estudo', 'r', 1, jogar(bb, ...vezes(10, 'JJ', 'fold'))), tipo: 'reforco' as const }
    const e = evolucaoDoSpot([reforco, treino], bb)
    expect(e.mapa['JJ']!.direcao).toBe('tight')
    expect(e).toMatchObject({ acerto: 1, mira: { x: 0, erro: 0 } })
  })
  test('sem nenhuma mão, tudo vazio', () => {
    const e = evolucaoDoSpot([], bb)
    expect([e.progresso.placar.maos, e.mira, e.media, e.ultima, e.acerto]).toEqual([0, null, null, null, null])
  })
})

describe('acerto por treino', () => {
  const d = (id: string, inicio: number, n: number, ...maos: Parameters<typeof jogar>[1][]) => ({ ...sessaoDe('desafio', id, inicio, jogar(btn, ...maos)), n })
  test('treino parado com 12 mãos conta no placar, mas a barra só aparece a partir de 20', () => {
    const inteiro = d('inteiro', 1, 2, ...vezes(27, 'AA', 'raise'), ...vezes(3, 'KK', 'fold'))
    const curto = d('curto', 2, 2, ...vezes(12, 'AA', 'raise'))
    expect(evolucaoDoSpot([inteiro, curto], btn).progresso.placar.maos).toBe(42)
    expect(treinosMedidos([inteiro, curto], [btn]).map((s) => [s.id, s.parcelaDeAcertos])).toEqual([['inteiro', 0.9]])
  })
  test('30 mãos divididas entre 2 spots: aparece nos dois, com as mãos de cada um', () => {
    const misto = sessaoDe('desafio', 'm', 1, jogar(btn, ...vezes(15, 'AA', 'raise')), jogar(bb, ...vezes(15, 'AA', 'raise')))
    expect(treinosMedidos([misto], [btn]).map((s) => s.maos)).toEqual([15])
    expect(treinosMedidos([misto], [bb]).map((s) => s.maos)).toEqual([15])
  })
  test('em ordem de data, com a dificuldade e os spots de cada um', () => {
    const misto = { ...sessaoDe('desafio', 'misto', 1, jogar(btn, ...vezes(15, 'AA', 'raise')), jogar(bb, ...vezes(15, 'AA', 'raise'))), n: 3 }
    expect(treinosMedidos([d('btn', 2, 1, ...vezes(20, 'AA', 'raise')), misto], [bb, btn]).map((t) => [t.id, t.n, t.spots])).toEqual([
      ['misto', 3, ['btn-open', 'bb-vs-utg']],
      ['btn', 1, ['btn-open']],
    ])
  })
})

test('foldava tudo e parou: a mira da média é tight, a da última está no centro', () => {
  const e = evolucaoDoSpot(
    [sessaoDe('desafio', 'a', 1, jogar(btn, ...vezes(20, 'AA', 'fold'))), sessaoDe('desafio', 'b', 2, jogar(btn, ...vezes(20, 'AA', 'raise')))],
    btn,
  )
  expect([e.media!.x, e.ultima!.x, e.diferenca]).toEqual([-1, 0, 100])
})

test('range editado (versão 2): a evolução ignora as mãos da versão 1 e diz quantas são', () => {
  const novo = bbVsUtg({ raise: 'QQ+' }, 'bb-vs-utg', 2)
  const e = evolucaoDoSpot([sessaoDe('desafio', 'a', 1, jogar(bb, ['AA', 'fold'], ['KK', 'fold'])), sessaoDe('desafio', 'b', 2, jogar(novo, ['AA', 'raise']))], novo)
  expect(e.progresso).toMatchObject({ placar: { maos: 1, erros: 0 }, maosDeOutraVersao: 2 })
  expect(e.mira).toMatchObject({ x: 0, erro: 0 })
  expect(e.media).toBeNull()
})

describe('que pontos a mira desenha', () => {
  /** Um treino no BB: 15 folds, `raise` mãos de 3bet (2 pagas) e 10 de call. */
  const noBB = (id: string, inicio: number, raise: number) =>
    sessaoDe('desafio', id, inicio, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(2, 'AA', 'call'), ...vezes(raise - 2, 'AA', 'raise'), ...vezes(10, 'JJ', 'call')))
  const pontos = (n: number, raise: number) => pontosDaMira(evolucaoDoSpot(Array.from({ length: n }, (_, i) => noBB(`${i}`, i, raise)), bb))!
  test('1 treino com 4 mãos de 3bet: um ponto só, na altura do centro', () =>
    expect(pontos(1, 4)).toMatchObject({ media: null, ultima: { y: 0, faltaVertical: true } }))
  test('2 treinos com 4 mãos de 3bet cada: nenhum lado basta, então um ponto só, do período, já com passive', () =>
    expect(pontos(2, 4)).toMatchObject({ media: null, ultima: { y: -4 / 16 } }))
  test('2 treinos com 7 mãos de 3bet cada: aparecem os dois pontos', () => {
    const p = pontos(2, 7)
    expect(p.media!.y).toBeCloseTo(-2 / 15)
    expect(p.ultima.y).toBeCloseTo(-2 / 15)
  })
  test('trocou de Hard para Insane: a média some, em vez de parecer que você piorou', () => {
    const hard = noBB('h', 1, 7)
    const insane = { ...noBB('i', 2, 7), n: 1 }
    expect(pontosDaMira(evolucaoDoSpot([hard, insane], bb))!.media).toBeNull()
    const e = evolucaoDoSpot([hard, { ...insane, decisoes: insane.decisoes.slice(0, 15) }], bb)
    // As mãos dos dois contam no mapa; o acerto é só do Insane, que foi todo certo.
    expect(e.progresso.placar.maos).toBe(47)
    expect(e.acerto).toBe(1)
  })
  test('sem mãos não há pontos', () => expect(pontosDaMira(evolucaoDoSpot([], bb))).toBeNull())
})

import { describe, expect, test } from 'vitest'
import { mapaDeErros } from '../../src/domain/mapa-de-erros.ts'
import { progressoDoSpot } from '../../src/domain/progresso.ts'
import type { Decisao } from '../../src/domain/pontuacao.ts'
import { bbVsUtg, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22, A9s-A2s' })
const mapa = (d: Decisao[]) => mapaDeErros(progressoDoSpot([sessaoDe('desafio', 'a', 1, d)], bb).porMao)

describe('mapa de erros suavizado pelas vizinhas de família', () => {
  test('foldou 88 uma vez: 88 conta 1 erro, 99 e 77 contam meio, TT não conta', () => {
    const m = mapa(jogar(bb, ['88', 'fold']))
    expect(m['88']).toEqual({ direcao: 'tight', forca: 1 / 2.5, errada: true })
    expect(m['99']).toEqual({ direcao: 'tight', forca: 0.5 / 2, errada: false })
    expect(m['77']).toEqual(m['99'])
    expect(m['TT']).toEqual({ forca: 0, errada: false })
  })
  test('acertos na mesma mão enfraquecem a cor: 1 erro em 4 é mais fraco que 1 em 1', () =>
    expect(mapa(jogar(bb, ['88', 'fold'], ...vezes(3, '88', 'call')))['88']!.forca).toBeCloseTo(1 / 5.5))
  test('acertos nas vizinhas também enfraquecem', () =>
    expect(mapa(jogar(bb, ['88', 'fold'], ['99', 'call'], ['77', 'call']))['88']!.forca).toBeCloseTo(1 / 3.5))
  test('suited e offsuit não se misturam: errar A5s não pinta A5o nem 55', () => {
    const m = mapa(jogar(bb, ['A5s', 'fold']))
    expect([m['A5o']!.forca, m['55']!.forca]).toEqual([0, 0])
    expect(m['A6s']!.forca).toBeGreaterThan(0)
  })
  test('a cor é o lado mais comum: 2 folds e 1 3bet com JJ é tight', () =>
    expect(mapa(jogar(bb, ['JJ', 'raise'], ['JJ', 'fold'], ['JJ', 'fold']))['JJ']!.direcao).toBe('tight'))
  test('empate entre a mão e as vizinhas: vale o erro da própria mão', () => {
    // JJ com 3bet uma vez (aggressive 1) contra QQ e TT foldadas (tight 0,5 + 0,5).
    const m = mapa(jogar(bb, ['QQ', 'fold'], ['TT', 'fold'], ['JJ', 'raise']))
    expect(m['JJ']!.direcao).toBe('aggressive')
  })
  test('nenhum erro: as 169 mãos sem cor', () => {
    const m = mapa(jogar(bb, ['88', 'call']))
    expect(Object.values(m)).toHaveLength(169)
    expect(Object.values(m).every((c) => c.forca === 0 && c.direcao === undefined)).toBe(true)
  })
})

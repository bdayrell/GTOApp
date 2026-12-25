import { describe, expect, test } from 'vitest'
import { mira } from '../../src/domain/mira.ts'
import { erroMaisComum, resultadoDaSessao } from '../../src/domain/resultado.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')
const spots = [bb, btn]

describe('o erro mais comum', () => {
  test('3 calls com mão de 3bet e 1 fold com mão de call: o erro mais comum é passive, 3 de 4', () =>
    expect(erroMaisComum(jogar(bb, ...vezes(3, 'AA', 'call'), ['JJ', 'fold'], ['72o', 'fold']))).toEqual({ direcao: 'passive', vezes: 3, de: 4 }))
  test('cada lado tem a sua direção', () => {
    expect(erroMaisComum(jogar(bb, ...vezes(2, 'JJ', 'fold')))!.direcao).toBe('tight')
    expect(erroMaisComum(jogar(bb, ...vezes(2, '72o', 'call')))!.direcao).toBe('loose')
    expect(erroMaisComum(jogar(bb, ...vezes(2, 'JJ', 'raise')))!.direcao).toBe('aggressive')
  })
  test('empate entre tight e loose: nenhum se destacou', () =>
    expect(erroMaisComum(jogar(btn, ['AA', 'fold'], ['72o', 'raise']))).toEqual({ direcao: null, vezes: 1, de: 2 }))
  test('sem erro não há erro mais comum', () => expect(erroMaisComum(jogar(btn, ['AA', 'raise']))).toBeNull())
  test('3 folds em 20 mãos de jogo e 2 opens em 5 de fold: mais folds, mas a mira é loose, então nenhum se destaca', () => {
    const maos = jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(17, 'AA', 'raise'), ...vezes(2, '72o', 'raise'), ...vezes(3, '72o', 'fold'))
    expect(mira(btn, maos)!.x).toBeGreaterThan(0)
    expect(erroMaisComum(maos)!.direcao).toBe('tight')
    expect(erroMaisComum(maos, mira(btn, maos))).toEqual({ direcao: null, vezes: 3, de: 5 })
  })
})

describe('resultado do desafio', () => {
  /** 15 mãos de jogo e 15 de fold, foldando `erros` das de jogo. */
  const desafio = (id: string, inicio: number, erros: number) =>
    sessaoDe('desafio', id, inicio, jogar(btn, ...vezes(erros, 'AA', 'fold'), ...vezes(15 - erros, 'AA', 'raise'), ...vezes(15, '72o', 'fold')))
  const [a, b, c] = [desafio('a', 1, 3), desafio('b', 2, 3), desafio('c', 3, 6)]

  test('80% hoje contra 90% de média: 10 pontos abaixo, e a mira de antes é a dos desafios anteriores', () => {
    const r = resultadoDaSessao(c, [a, b, c], spots)
    expect(r.diferenca).toBe(-10)
    expect(r.hoje!.x).toBeCloseTo(-0.4)
    expect(r.antes!.x).toBeCloseTo(-0.2)
    expect(r.spots.map((s) => s.id)).toEqual(['btn-open'])
  })
  test('desafio que veio depois não entra na média de antes', () =>
    expect(resultadoDaSessao(a, [a, b, c], spots)).toMatchObject({ antes: null, diferenca: null }))
  test('estudo e desafio de outro spot também não entram', () => {
    const estudo = { ...a, modo: 'estudo' as const }
    const outro = sessaoDe('desafio', 'o', 1, jogar(bb, ...vezes(15, 'AA', 'fold'), ...vezes(15, '72o', 'fold')))
    expect(resultadoDaSessao(c, [estudo, outro, c], spots)).toMatchObject({ antes: null, diferenca: null })
  })
  test('90% no Easy não vira média para um desafio Hard', () => {
    const easy = { ...a, n: 0 }
    expect(resultadoDaSessao(c, [easy, c], spots)).toMatchObject({ antes: null, diferenca: null })
    expect(resultadoDaSessao({ ...c, n: 2 }, [a, c], spots).diferenca).toBe(-10)
  })
  test('com 5 mãos de antes ainda não há média para comparar', () => {
    const curto = sessaoDe('desafio', 'x', 1, jogar(btn, ...vezes(5, 'AA', 'raise')))
    expect(resultadoDaSessao(c, [curto, c], spots)).toMatchObject({ antes: null, diferenca: null })
  })
  test('encerrado com 20 mãos: não está completo e não se compara com a média', () => {
    const parou = sessaoDe('desafio', 'p', 4, jogar(btn, ...vezes(10, 'AA', 'raise'), ...vezes(10, '72o', 'fold')))
    expect(resultadoDaSessao(parou, [a, b, parou], spots)).toMatchObject({ completo: false, diferenca: null })
    expect(resultadoDaSessao(c, [c], spots).completo).toBe(true)
  })
  test('com dois spots não há mapa, e a mira só fala de tight e loose', () => {
    const misto = sessaoDe('desafio', 'm', 5, jogar(btn, ...vezes(8, 'AA', 'raise'), ...vezes(7, '72o', 'fold')), jogar(bb, ...vezes(7, 'AA', 'call'), ...vezes(8, '72o', 'fold')))
    const r = resultadoDaSessao(misto, [misto], spots)
    expect(r.mapa).toBeNull()
    expect(r.hoje).toMatchObject({ soHorizontal: true, x: 0, y: 0 })
  })
  test('com um spot, o mapa é só o desta sessão', () => {
    const limpo = desafio('l', 9, 0)
    expect(resultadoDaSessao(limpo, [c, limpo], spots).mapa!['AA']!.errada).toBe(false)
    expect(resultadoDaSessao(c, [c, limpo], spots).mapa!['AA']!.errada).toBe(true)
  })
})

test('conta erros grosseiros e acertos lentos', () => {
  const s = sessaoDe('estudo', 'e', 1, jogar(bb, ['72o', 'raise'], ['JJ', 'fold']))
  s.decisoes.push({ ...jogar(bb, ['AA', 'raise'])[0]!, lento: true })
  expect(resultadoDaSessao(s, [s], spots)).toMatchObject({ placar: { maos: 3, erros: 2, errosGrosseiros: 1 }, lentos: 1, antes: null })
})

test('pagou as 7 mãos de 3bet de um desafio: a mira de hoje desce, e a de antes se compara na mesma altura', () => {
  const noBB = (id: string, inicio: number) =>
    sessaoDe('desafio', id, inicio, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(7, 'AA', 'call'), ...vezes(8, 'JJ', 'call')))
  const [a, b, c] = [noBB('a', 1), noBB('b', 2), noBB('c', 3)]
  const r = resultadoDaSessao(c, [a, b, c], spots)
  expect(r.hoje!.y).toBeCloseTo(-7 / 15)
  expect(r.antes!.y).toBeLessThan(0)
  expect(erroMaisComum(c.decisoes, r.hoje)).toEqual({ direcao: 'passive', vezes: 7, de: 7 })
})

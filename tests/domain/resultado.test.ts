import { describe, expect, test } from 'vitest'
import { mira } from '../../src/domain/mira.ts'
import { erroMaisComum, resultadoDaSessao } from '../../src/domain/resultado.ts'
import { bbVsUtg, btnOpen, comRange, jogar, sessaoDe, vezes } from './ajuda.ts'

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

describe('fim do treino', () => {
  /** 15 mãos de jogo e 15 de fold, foldando `erros` das de jogo. */
  const treino = (id: string, inicio: number, erros: number) =>
    sessaoDe('desafio', id, inicio, jogar(btn, ...vezes(erros, 'AA', 'fold'), ...vezes(15 - erros, 'AA', 'raise'), ...vezes(15, '72o', 'fold')))
  const [a, b, c] = [treino('a', 1, 3), treino('b', 2, 3), treino('c', 3, 7)]

  test('77% agora contra 90% de média: 13 pontos abaixo, e a mira da média é a dos treinos anteriores', () => {
    const r = resultadoDaSessao(c, [a, b, c], spots)
    expect(r.diferenca).toBe(-13)
    expect(r.ultima!.x).toBeCloseTo(-7 / 15)
    expect(r.media!.x).toBeCloseTo(-0.2)
    expect(r.spots.map((s) => s.id)).toEqual(['btn-open'])
  })
  test('treino que veio depois não entra na média', () =>
    expect(resultadoDaSessao(a, [a, b, c], spots)).toMatchObject({ media: null, diferenca: null }))
  test('estudo sem o range entra na média; com o range, e de outro spot, não', () => {
    const outro = sessaoDe('desafio', 'o', 1, jogar(bb, ...vezes(15, 'AA', 'fold'), ...vezes(15, '72o', 'fold')))
    expect(resultadoDaSessao(c, [{ ...a, modo: 'estudo' }, c], spots).diferenca).toBe(-13)
    expect(resultadoDaSessao(c, [{ ...a, modo: 'estudo', decisoes: comRange(a.decisoes) }, outro, c], spots)).toMatchObject({ media: null, diferenca: null })
  })
  test('90% no Easy não vira média para um treino Hard', () => {
    expect(resultadoDaSessao(c, [{ ...a, n: 0 }, c], spots)).toMatchObject({ media: null, diferenca: null })
    expect(resultadoDaSessao({ ...c, n: 2 }, [a, c], spots).diferenca).toBe(-13)
  })
  test('com 5 mãos de antes, ou só 12 agora, ainda não compara', () => {
    const curto = sessaoDe('desafio', 'x', 1, jogar(btn, ...vezes(5, 'AA', 'raise')))
    expect(resultadoDaSessao(c, [curto, c], spots).diferenca).toBeNull()
    expect(resultadoDaSessao({ ...c, decisoes: c.decisoes.slice(0, 12) }, [a, c], spots).diferenca).toBeNull()
  })
  test('reforço: mostra o placar, mas não mede nem compara', () =>
    expect(resultadoDaSessao({ ...c, tipo: 'reforco' }, [a, b, c], spots)).toMatchObject({ placar: { maos: 30 }, ultima: null, media: null, diferenca: null }))
  test('com dois spots, a mira só fala de tight e loose', () => {
    const misto = sessaoDe('desafio', 'm', 5, jogar(btn, ...vezes(8, 'AA', 'raise'), ...vezes(7, '72o', 'fold')), jogar(bb, ...vezes(7, 'AA', 'call'), ...vezes(8, '72o', 'fold')))
    expect(resultadoDaSessao(misto, [misto], spots).ultima).toMatchObject({ soHorizontal: true, x: 0, y: 0 })
  })
})

test('conta erros grosseiros e acertos lentos', () => {
  const s = sessaoDe('estudo', 'e', 1, jogar(bb, ['72o', 'raise'], ['JJ', 'fold']))
  s.decisoes.push({ ...jogar(bb, ['AA', 'raise'])[0]!, lento: true })
  expect(resultadoDaSessao(s, [s], spots)).toMatchObject({ placar: { maos: 3, erros: 2, errosGrosseiros: 1 }, lentos: 1, media: null })
})

test('pagou as 7 mãos de 3bet de um treino: a mira da última desce, e a da média se compara na mesma altura', () => {
  const noBB = (id: string, inicio: number) =>
    sessaoDe('desafio', id, inicio, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(7, 'AA', 'call'), ...vezes(8, 'JJ', 'call')))
  const [a, b, c] = [noBB('a', 1), noBB('b', 2), noBB('c', 3)]
  const r = resultadoDaSessao(c, [a, b, c], spots)
  expect(r.ultima!.y).toBeCloseTo(-7 / 15)
  expect(r.media!.y).toBeLessThan(0)
  expect(erroMaisComum(c.decisoes, r.ultima)).toEqual({ direcao: 'passive', vezes: 7, de: 7 })
})

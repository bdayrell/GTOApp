import { describe, expect, test } from 'vitest'
import { conclusao, resultadoDaSessao } from '../../src/domain/resultado.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')
const spots = [bb, btn]

describe('a conclusão em uma frase', () => {
  test('3 calls com mão de 3bet e 1 fold com mão de call: o erro mais comum é pagar mão de raise', () =>
    expect(conclusao(jogar(bb, ...vezes(3, 'AA', 'call'), ['JJ', 'fold'], ['72o', 'fold']))).toBe(
      '1 de 5. O erro mais comum foi pagar mão de raise.',
    ))
  test('cada lado tem o seu nome', () => {
    expect(conclusao(jogar(bb, ...vezes(2, 'JJ', 'fold')))).toContain('foldar mão de jogo')
    expect(conclusao(jogar(bb, ...vezes(2, '72o', 'call')))).toContain('jogar mão de fold')
    expect(conclusao(jogar(bb, ...vezes(2, 'JJ', 'raise')))).toContain('aumentar mão de call')
  })
  test('um erro só não é "o mais comum"', () =>
    expect(conclusao(jogar(btn, ['AA', 'fold'], ['KK', 'raise']))).toBe('1 de 2. O único erro foi foldar mão de jogo.'))
  test('empate entre tight e loose: nenhum se destacou', () =>
    expect(conclusao(jogar(btn, ['AA', 'fold'], ['72o', 'raise']))).toBe('0 de 2. Nenhum tipo de erro se destacou.'))
  test('sem erro', () => expect(conclusao(jogar(btn, ['AA', 'raise']))).toBe('1 de 1. Nenhum erro.'))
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

test('um desafio só no BB tem 7 mãos de 3bet: hoje fica na altura do centro, e a média de antes também', () => {
  const noBB = (id: string, inicio: number) =>
    sessaoDe('desafio', id, inicio, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(7, 'AA', 'call'), ...vezes(8, 'JJ', 'call')))
  const [a, b, c] = [noBB('a', 1), noBB('b', 2), noBB('c', 3)]
  const r = resultadoDaSessao(c, [a, b, c], spots)
  expect(r.hoje).toMatchObject({ y: 0, faltaVertical: true })
  // Se "antes" descesse sozinho, pareceria que hoje você parou de pagar demais.
  expect(r.antes!.y).toBe(0)
  expect(conclusao(c.decisoes)).toBe('23 de 30. O erro mais comum foi pagar mão de raise.')
})

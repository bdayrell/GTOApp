import { describe, expect, test } from 'vitest'
import { album, fichaDoJogador } from '../../src/domain/personagem.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('quem você foi na mesa', () => {
  test('foldou 3 de 10 mãos de jogo: Tartaruga, "Fold demais"', () => {
    const f = fichaDoJogador(jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(7, 'AA', 'raise'), ...vezes(10, '72o', 'fold')), null)!
    expect(f).toMatchObject({ quem: 'tartaruga', titulo: 'Fold demais' })
    expect(f.explica).toContain('3 de 10')
  })
  test('foldou 5 de 10 mãos de jogo: já é exagero, Avestruz', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(5, 'AA', 'fold'), ...vezes(5, 'AA', 'raise'), ...vezes(10, '72o', 'fold')), null)!.quem).toBe('avestruz'))
  test('abriu 3 de 10 mãos de fold: Guaxinim, "Mãos demais"', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(10, 'AA', 'raise'), ...vezes(3, '72o', 'raise'), ...vezes(7, '72o', 'fold')), null)).toMatchObject({
      quem: 'guaxinim', titulo: 'Mãos demais',
    }))
  test('abriu 5 de 10 mãos de fold: já é exagero, Polvo', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(10, 'AA', 'raise'), ...vezes(5, '72o', 'raise'), ...vezes(5, '72o', 'fold')), null)).toMatchObject({
      quem: 'polvo', titulo: 'Todo pote serve',
    }))
  test('pagou 6 de 7 mãos de 3bet: Preguiça, "Faltou raise", e a explicação fala em jogo passivo', () => {
    const f = fichaDoJogador(jogar(bb, ...vezes(6, 'AA', 'call'), ['AA', 'raise'], ...vezes(8, 'JJ', 'call'), ...vezes(15, '72o', 'fold')), null)!
    expect(f).toMatchObject({ quem: 'preguica', titulo: 'Faltou raise' })
    expect(f.explica).toContain('passivo')
    expect(f.explica).toContain('6 de 7')
  })
  test('deu 3bet com 6 de 8 mãos de call: Touro, "Raise demais"', () =>
    expect(fichaDoJogador(jogar(bb, ...vezes(7, 'AA', 'raise'), ...vezes(6, 'JJ', 'raise'), ...vezes(2, 'JJ', 'call'), ...vezes(15, '72o', 'fold')), null)).toMatchObject({
      quem: 'touro', titulo: 'Raise demais',
    }))
  test('28 de 30 certas: Tubarão', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(2, 'AA', 'fold'), ...vezes(13, 'AA', 'raise'), ...vezes(15, '72o', 'fold')), null)!.quem).toBe('tubarao'))
  test('27 de 30 certas, com os 3 erros de fold: o jeito fala mais alto que o acerto, Tartaruga', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(12, 'AA', 'raise'), ...vezes(15, '72o', 'fold')), null)!.quem).toBe('tartaruga'))
  test('97 de 100 certas: 3 folds a mais somem no meio de tantas mãos, Tubarão', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(47, 'AA', 'raise'), ...vezes(50, '72o', 'fold')), null)!.quem).toBe('tubarao'))

  // AQs mistura: 3bet 40%, call 60%. Os dois são aceitos.
  const misto = bbVsUtg({ raise: 'AQs:0.4', call: 'AQs:0.6' })
  test('10 AQs, em que o range dá 3bet em 4, e você só pagou: 100% de acerto, e mesmo assim Preguiça', () => {
    const f = fichaDoJogador(jogar(misto, ...vezes(10, 'AQs', 'call'), ...vezes(10, '72o', 'fold')), null)!
    expect(f).toMatchObject({ quem: 'preguica', titulo: 'Faltou raise' })
    expect(f.explica).toContain('nenhum raise em mãos em que o range daria uns 4')
  })
  test('os mesmos 10 AQs com 3bet em todos: Touro; com 3bet em 3: na medida, Tubarão', () => {
    expect(fichaDoJogador(jogar(misto, ...vezes(10, 'AQs', 'raise'), ...vezes(10, '72o', 'fold')), null)!.quem).toBe('touro')
    expect(fichaDoJogador(jogar(misto, ...vezes(3, 'AQs', 'raise'), ...vezes(7, 'AQs', 'call'), ...vezes(10, '72o', 'fold')), null)!.quem).toBe('tubarao')
  })

  test('4 folds a mais e 3 entradas a mais: nenhum lado domina, Camaleão', () => {
    const f = fichaDoJogador(jogar(btn, ...vezes(4, 'AA', 'fold'), ...vezes(11, 'AA', 'raise'), ...vezes(3, '72o', 'raise'), ...vezes(12, '72o', 'fold')), null)!
    expect(f.quem).toBe('camaleao')
    expect(f.explica).toContain('4 folds a mais e 3 entradas a mais')
  })
  test('2 erros em 10 mãos, os dois de fold: ainda é pouco para dar nome ao jeito de errar', () => {
    const f = fichaDoJogador(jogar(btn, ...vezes(2, 'AA', 'fold'), ...vezes(8, 'AA', 'raise')), null)!
    expect(f.quem).toBe('camaleao')
    expect(f.explica).toContain('2 folds a mais.')
  })
  test('9 mãos: poucas para dizer quem você é', () => expect(fichaDoJogador(jogar(btn, ...vezes(9, 'AA', 'fold')), null)).toBeNull())
})

describe('quem já apareceu', () => {
  test('dois treinos de Tubarão e um de Tartaruga; o reforço e o treino de 5 mãos não contam', () => {
    const certo = jogar(btn, ...vezes(10, 'AA', 'raise'))
    const tight = jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(7, 'AA', 'raise'))
    const vezesDe = album(
      [
        sessaoDe('desafio', 'a', 1, certo),
        sessaoDe('estudo', 'b', 2, certo),
        sessaoDe('desafio', 'c', 3, tight),
        { ...sessaoDe('estudo', 'd', 4, tight), tipo: 'reforco' },
        sessaoDe('desafio', 'e', 5, certo.slice(0, 5)),
      ],
      [btn],
    )
    expect(vezesDe).toMatchObject({ tubarao: 2, tartaruga: 1, avestruz: 0, camaleao: 0 })
  })
})

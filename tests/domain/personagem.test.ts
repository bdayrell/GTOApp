import { describe, expect, test } from 'vitest'
import { fichaDoJogador } from '../../src/domain/personagem.ts'
import { bbVsUtg, btnOpen, jogar, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('quem você foi na mesa', () => {
  test('foldou 5 de 10 mãos de jogo: Tartaruga, "Fold demais"', () => {
    const f = fichaDoJogador(jogar(btn, ...vezes(5, 'AA', 'fold'), ...vezes(5, 'AA', 'raise'), ...vezes(10, '72o', 'fold')), null)!
    expect(f).toMatchObject({ quem: 'tartaruga', titulo: 'Fold demais' })
    expect(f.explica).toContain('5 de 10')
  })
  test('abriu 5 de 10 mãos de fold: Polvo, "Mãos demais"', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(10, 'AA', 'raise'), ...vezes(5, '72o', 'raise'), ...vezes(5, '72o', 'fold')), null)).toMatchObject({
      quem: 'polvo', titulo: 'Mãos demais',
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
  test('27 de 30 certas: Tubarão, mesmo que os 3 erros sejam do mesmo lado', () =>
    expect(fichaDoJogador(jogar(btn, ...vezes(3, 'AA', 'fold'), ...vezes(12, 'AA', 'raise'), ...vezes(15, '72o', 'fold')), null)!.quem).toBe('tubarao'))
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

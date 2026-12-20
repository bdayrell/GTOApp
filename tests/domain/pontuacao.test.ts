import { describe, expect, test } from 'vitest'
import { avaliar, pontos } from '../../src/domain/pontuacao.ts'
import { bbVsUtg } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo, KQs:0.3, A5s:0.5, 98s:0.04', call: 'JJ-22, AQs-A6s, KQs:0.7, A5s:0.5, 98s:0.16' })
const nota = (mao: string, acao: 'fold' | 'call' | 'raise') => avaliar(bb, mao, acao, 1000, 5).nota

describe('KQs no BB vs UTG: 30% 3bet, 70% call', () => {
  test('call é melhor', () => expect(nota('KQs', 'call')).toBe('melhor'))
  test('3bet é aceita', () => expect(nota('KQs', 'raise')).toBe('aceita'))
  test('fold é erro', () => expect(nota('KQs', 'fold')).toBe('erro'))
})

describe('notas', () => {
  test('98s 4/16/80 (simplificado 0/16/84): fold é melhor, call é aceita, 3bet é erro', () => {
    expect([nota('98s', 'fold'), nota('98s', 'call'), nota('98s', 'raise')]).toEqual(['melhor', 'aceita', 'erro'])
  })
  test('A5s 50/50 entre 3bet e call: as duas são melhor', () => {
    expect([nota('A5s', 'raise'), nota('A5s', 'call'), nota('A5s', 'fold')]).toEqual(['melhor', 'melhor', 'erro'])
  })
  test('melhor e aceita valem 1 ponto; erro vale 0', () =>
    expect([pontos('melhor'), pontos('aceita'), pontos('erro')]).toEqual([1, 1, 0]))
})

describe('gravidade do erro', () => {
  const pares = bbVsUtg({ raise: '22+' })
  test('errar mão de nível 1 ou 2 é erro de borda', () => {
    expect(pares.niveis['T7s']).toBe(2)
    expect(avaliar(pares, 'AA', 'fold', 1000, 5).gravidade).toBe('borda')
    expect(avaliar(pares, 'T7s', 'raise', 1000, 5).gravidade).toBe('borda')
  })
  test('errar mão de nível 3 ou mais é erro grave: 3bet com 72o', () => {
    expect(pares.niveis['72o']).toBeGreaterThanOrEqual(3)
    expect(avaliar(pares, '72o', 'raise', 1000, 5).gravidade).toBe('grave')
  })
  test('range 100% fold não tem borda: jogar qualquer mão é erro grave', () =>
    expect(avaliar(bbVsUtg({}), 'AA', 'raise', 1000, 5).gravidade).toBe('grave'))
  test('acerto não tem gravidade', () =>
    expect(avaliar(pares, 'AA', 'raise', 1000, 5).gravidade).toBeUndefined())
})

describe('tempo, com limite de 5 segundos', () => {
  test('acerto em 5.1 s é lento; em 5 s não é', () => {
    expect(avaliar(bb, 'AA', 'raise', 5100, 5).lento).toBe(true)
    expect(avaliar(bb, 'AA', 'raise', 5000, 5).lento).toBe(false)
  })
  test('acerto lento continua valendo 1 ponto', () =>
    expect(pontos(avaliar(bb, 'AA', 'raise', 9000, 5).nota)).toBe(1))
  test('erro demorado é erro, não acerto lento', () =>
    expect(avaliar(bb, 'AA', 'fold', 9000, 5).lento).toBe(false))
})

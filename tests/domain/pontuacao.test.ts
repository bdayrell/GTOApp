import { describe, expect, test } from 'vitest'
import { avaliar, notasDasAcoes, pontos } from '../../src/domain/pontuacao.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo, KQs:0.3, A5s:0.5, 98s:0.04', call: 'JJ-22, AQs-A6s, KQs:0.7, A5s:0.5, 98s:0.16' })
const nota = (mao: string, acao: 'fold' | 'call' | 'raise') => avaliar(bb, mao, acao, 1000, 5).nota

describe('KQs no BB vs UTG: 30% 3bet, 70% call', () => {
  test('call é melhor', () => expect(nota('KQs', 'call')).toBe('melhor'))
  test('3bet é aceita', () => expect(nota('KQs', 'raise')).toBe('aceita'))
  test('fold é erro', () => expect(nota('KQs', 'fold')).toBe('erro'))
})

describe('nota de cada botão, para mostrar depois de responder', () => {
  test('KQs 30% 3bet e 70% call: call ✓✓, 3bet ✓, fold ✗', () =>
    expect(notasDasAcoes(bb, 'KQs')).toEqual({ call: 'melhor', raise: 'aceita', fold: 'erro' }))
  test('só as ações do spot entram: no open do BTN, fold e raise', () =>
    expect(notasDasAcoes(btnOpen('AA'), 'AA')).toEqual({ fold: 'erro', raise: 'melhor' }))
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
  const sb = bbVsUtg({ raise: 'T8s+, 99+' })
  test('errar mão de nível 1 é erro marginal: 3bet com T7s, fold com T8s', () => {
    expect([sb.niveis['T7s'], sb.niveis['T8s']]).toEqual([1, 1])
    expect(avaliar(sb, 'T7s', 'raise', 1000, 5).gravidade).toBe('marginal')
    expect(avaliar(sb, 'T8s', 'fold', 1000, 5).gravidade).toBe('marginal')
  })
  test('errar mão de nível 2 já é erro grosseiro: 3bet com T6s', () => {
    expect(sb.niveis['T6s']).toBe(2)
    expect(avaliar(sb, 'T6s', 'raise', 1000, 5).gravidade).toBe('grosseiro')
  })
  test('mão sem borda é erro grosseiro: 3bet com 72o', () => {
    expect(sb.niveis['72o']).toBeNull()
    expect(avaliar(sb, '72o', 'raise', 1000, 5).gravidade).toBe('grosseiro')
  })
  test('range 100% fold não tem borda: jogar qualquer mão é erro grosseiro', () =>
    expect(avaliar(bbVsUtg({}), 'AA', 'raise', 1000, 5).gravidade).toBe('grosseiro'))
  test('acerto não tem gravidade', () =>
    expect(avaliar(sb, 'AA', 'raise', 1000, 5).gravidade).toBeUndefined())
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

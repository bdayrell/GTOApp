import { describe, expect, test } from 'vitest'
import { acaoDominante, ehMista, limiaresDoSpot, simplificar } from '../../src/domain/simplificacao.ts'

const padrao = { minFreq: 0.15, maxFreq: 0.85 }
const simples = (raise: number, call: number, fold: number, limiares = padrao) => {
  const f = simplificar({ fold, call, raise }, limiares)
  return [f.raise, f.call, f.fold].map((v) => Math.round(v! * 100))
}

describe('simplificação por célula (3bet/call/fold)', () => {
  test('4/16/80 vira 0/16/84: o 3bet de 4% some e o fold continua abaixo de 85%', () =>
    expect(simples(0.04, 0.16, 0.8)).toEqual([0, 16, 84]))
  test('5/10/85 vira fold 100%', () => expect(simples(0.05, 0.1, 0.85)).toEqual([0, 0, 100]))
  test('10/90 vira call 100%', () => expect(simples(0.1, 0.9, 0)).toEqual([0, 100, 0]))
  test('30/70 continua mista', () => expect(simples(0.3, 0.7, 0)).toEqual([30, 70, 0]))
  test('15/85: 15% não é "abaixo de 15%", mas 85% já vira 100%', () =>
    expect(simples(0, 0.15, 0.85)).toEqual([0, 0, 100]))
  test('15/15/70 fica igual: 15% ainda conta', () => expect(simples(0.15, 0.15, 0.7)).toEqual([15, 15, 70]))
  test('14/16/70 vira 0/16/84', () => expect(simples(0.14, 0.16, 0.7)).toEqual([0, 16, 84]))
  test('mão pura não muda', () => expect(simples(0, 0, 1)).toEqual([0, 0, 100]))
  test('limiares 0% e 100% desligam a simplificação', () =>
    expect(simples(0.04, 0.16, 0.8, { minFreq: 0, maxFreq: 1 })).toEqual([4, 16, 80]))
})

describe('ação dominante e mão mista', () => {
  test('KQs com 3bet 30% e call 70%: dominante é call e a mão é mista', () => {
    const f = { fold: 0, call: 0.7, raise: 0.3 }
    expect(acaoDominante(f)).toBe('call')
    expect(ehMista(f)).toBe(true)
  })
  test('AA 3bet 100% não é mista', () => expect(ehMista({ fold: 0, call: 0, raise: 1 })).toBe(false))
  test('empate 50/50 entre 3bet e call: dominante é a mais agressiva, 3bet', () => {
    expect(acaoDominante({ fold: 0, call: 0.5, raise: 0.5 })).toBe('raise')
    expect(acaoDominante({ raise: 0.5, call: 0.5, fold: 0 })).toBe('raise')
  })
})

describe('limiares', () => {
  test('spot sem "simplify" usa os limiares globais', () => expect(limiaresDoSpot({}, padrao)).toEqual(padrao))
  test('spot com "simplify" sobrescreve só o que escreveu', () =>
    expect(limiaresDoSpot({ simplify: { minFreq: 0.05 } }, padrao)).toEqual({ minFreq: 0.05, maxFreq: 0.85 }))
})

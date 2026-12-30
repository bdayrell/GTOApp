import { describe, expect, test } from 'vitest'
import { frequenciaDeRaise, frequenciaNaMesa, lerFrequencia } from '../../src/domain/frequencia.ts'
import { bbVsUtg, btnOpen, jogar, vezes } from './ajuda.ts'

/** AQs: 3bet 40%, call 60%. KK: sempre 3bet. 77: sempre call. */
const bb = bbVsUtg({ raise: 'KK, AQs:0.4', call: '77, AQs:0.6' })

describe('raise contra call, nas mesmas mãos', () => {
  test('10 AQs pagos, 2 KK com 3bet e 3 pares de 77 pagos: 2 raises seus, 6 do range', () => {
    const f = frequenciaDeRaise(jogar(bb, ...vezes(10, 'AQs', 'call'), ...vezes(2, 'KK', 'raise'), ...vezes(3, '77', 'call')))
    expect(f.maos).toBe(15)
    expect(f.dados).toBe(2)
    expect(f.esperados).toBeCloseTo(6)
  })
  test('fold seu e mão que o range larga ficam de fora: ali a conta é de tight e loose', () =>
    expect(frequenciaDeRaise(jogar(bb, ...vezes(4, 'KK', 'fold'), ...vezes(5, '72o', 'raise'), ...vezes(6, '72o', 'fold'))).maos).toBe(0))
  test('open: sem call no spot, você e o range sempre empatam', () => {
    const f = frequenciaDeRaise(jogar(btnOpen('22+'), ...vezes(20, 'AA', 'raise')))
    expect(f.dados).toBe(f.esperados)
  })
  test('mão antiga, sem as frequências guardadas: vale a ação que o range mais joga', () => {
    const antigas = jogar(bb, ...vezes(5, 'AQs', 'raise')).map((d) => ({ ...d, frequencias: undefined }))
    expect(frequenciaDeRaise(antigas)).toEqual({ maos: 5, dados: 5, esperados: 0 })
  })
})

describe('como seria na mesa', () => {
  test('sempre a melhor ação: 10 KK com 3bet e 10 AQs pagos parecem meio a meio, mas AQs mistura e KK vem mais', () => {
    const f = frequenciaNaMesa(jogar(bb, ...vezes(10, 'KK', 'raise'), ...vezes(10, 'AQs', 'call')))
    // KK tem 6 combos e AQs tem 4: você dá 3bet em 6 de 10, e o range, em 6 + 1,6.
    expect(f.voce).toBeCloseTo(0.6)
    expect(f.range).toBeCloseTo(0.76)
  })
  test('ver a mesma mão mais vezes não muda o peso dela', () => {
    const [uma, muitas] = [1, 20].map((n) => frequenciaNaMesa(jogar(bb, ...vezes(n, 'KK', 'raise'), ['77', 'call'])))
    expect(muitas!.voce).toBeCloseTo(uma!.voce)
    expect(uma!.voce).toBeCloseTo(0.5)
  })
  test('sem nenhuma mão no pote: zero, sem conta impossível', () =>
    expect(frequenciaNaMesa(jogar(bb, ['72o', 'fold']))).toEqual({ maos: 0, voce: 0, range: 0 }))
})

describe('o que dá para afirmar', () => {
  test('100 mãos: ainda nada, mesmo com a diferença grande', () => expect(lerFrequencia({ maos: 100, voce: 0, range: 0.4 })).toBeNull())
  test('120 mãos: 13% contra 35% é menos raise; 30% contra 35% está na medida; 50% é mais', () => {
    expect(lerFrequencia({ maos: 120, voce: 0.13, range: 0.35 })).toBe('menos')
    expect(lerFrequencia({ maos: 120, voce: 0.3, range: 0.35 })).toBe('na medida')
    expect(lerFrequencia({ maos: 120, voce: 0.5, range: 0.35 })).toBe('mais')
  })
})

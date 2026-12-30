import { describe, expect, test } from 'vitest'
import { maosDaSemana } from '../../src/domain/inicio.ts'
import { bbVsUtg, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const agora = new Date(2026, 11, 24, 10).getTime()
const em = (dia: number, hora = 12) => new Date(2026, 11, dia, hora).getTime()

describe('mãos da semana', () => {
  test('conta estudo e desafio, dia a dia, terminando hoje', () => {
    const s = maosDaSemana(
      [
        { ...sessaoDe('estudo', 'a', em(24, 1)), decisoes: jogar(bb, ...vezes(3, 'AA', 'raise')).map((d) => ({ ...d, em: em(24, 1) })) },
        { ...sessaoDe('desafio', 'b', em(18)), decisoes: jogar(bb, ...vezes(2, 'AA', 'raise')).map((d) => ({ ...d, em: em(18) })) },
        { ...sessaoDe('desafio', 'c', em(17)), decisoes: jogar(bb, ['AA', 'raise']).map((d) => ({ ...d, em: em(17, 23) })) },
      ],
      agora,
    )
    expect(s.dias.map((d) => d.maos)).toEqual([2, 0, 0, 0, 0, 0, 3])
    // 24/12/2026 é quinta-feira.
    expect(s.dias.map((d) => d.letra).join('')).toBe('SSDSTQQ')
    expect(s).toMatchObject({ maos: 5, diasJogados: 2 })
  })
})

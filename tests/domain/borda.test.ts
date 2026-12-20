import { describe, expect, test } from 'vitest'
import { maosAteNivel, niveisDeBorda, temBorda } from '../../src/domain/borda.ts'
import { RANKS, TODAS_AS_MAOS, celulaDaMao, type Mao } from '../../src/domain/maos.ts'
import type { Frequencias, Grade } from '../../src/domain/spot.ts'

const FOLD: Frequencias = { fold: 1, call: 0, raise: 0 }
const CALL: Frequencias = { fold: 0, call: 1, raise: 0 }
const RAISE: Frequencias = { fold: 0, call: 0, raise: 1 }

const grade = (escolher: (mao: Mao, linha: number, coluna: number) => Frequencias): Grade =>
  Object.fromEntries(
    TODAS_AS_MAOS.map((m) => {
      const { linha, coluna } = celulaDaMao(m)
      return [m, escolher(m, linha, coluna)]
    }),
  )

/** Da coluna do 5 para a direita é call, o resto é fold: A5s call, A6s fold. */
const COLUNA_DO_5 = RANKS.indexOf('5')
const a5sCallA6sFold = grade((_m, _l, coluna) => (coluna >= COLUNA_DO_5 ? CALL : FOLD))

describe('A5s call 100% e A6s fold 100%', () => {
  const niveis = niveisDeBorda(a5sCallA6sFold)
  test('A5s e A6s são nível 1: os dois lados da troca', () => {
    expect(niveis['A5s']).toBe(1)
    expect(niveis['A6s']).toBe(1)
  })
  test('A4s e A7s são nível 2; A3s e A8s são nível 3', () => {
    expect([niveis['A4s'], niveis['A7s'], niveis['A3s'], niveis['A8s']]).toEqual([2, 2, 3, 3])
  })
  test('no Ax suited, N=2 inclui de A4s a A7s e deixa fora A3s e A8s', () => {
    const axs = maosAteNivel(niveis, 2).filter((m) => m.startsWith('A') && m.endsWith('s'))
    expect(axs.sort()).toEqual(['A4s', 'A5s', 'A6s', 'A7s'])
  })
  test('N=1 inclui só A5s e A6s; N=3 vai de A3s a A8s', () => {
    const axs = (n: number) => maosAteNivel(niveis, n).filter((m) => /^A.s$/.test(m)).sort()
    expect(axs(1)).toEqual(['A5s', 'A6s'])
    expect(axs(3)).toEqual(['A3s', 'A4s', 'A5s', 'A6s', 'A7s', 'A8s'])
  })
})

describe('célula mista cercada de células puras', () => {
  const mista = grade((m) => (m === 'T6s' ? { fold: 0.5, call: 0.5, raise: 0 } : FOLD))
  const niveis = niveisDeBorda(mista)
  test('T6s mista e os 8 vizinhos são nível 1, e mais nenhuma mão', () => {
    expect(maosAteNivel(niveis, 1).sort()).toEqual(
      ['T6s', 'J7s', 'J6s', 'J5s', 'T7s', 'T5s', '97s', '96s', '95s'].sort(),
    )
  })
  test('fold 100% ao lado de fold dominante misto conta como mudança de perfil', () => {
    const g = grade((m) => (m === 'T6s' ? { fold: 0.7, call: 0.3, raise: 0 } : FOLD))
    expect(niveisDeBorda(g)['T6s']).toBe(1)
  })
})

describe('casos especiais', () => {
  test('range 100% fold não tem borda: nenhuma mão para o modo difícil', () => {
    const niveis = niveisDeBorda(grade(() => FOLD))
    expect(temBorda(niveis)).toBe(false)
    expect(maosAteNivel(niveis, 3)).toEqual([])
    expect(niveis['AA']).toBeNull()
  })
  test('a fronteira entre call e 3bet conta como borda', () => {
    const niveis = niveisDeBorda(grade((_m, _l, coluna) => (coluna >= COLUNA_DO_5 ? CALL : RAISE)))
    expect([niveis['A6s'], niveis['A5s'], niveis['A4s']]).toEqual([1, 1, 2])
  })
  test('duas mistas vizinhas com a mesma ação dominante não têm mudança entre si', () => {
    const niveis = niveisDeBorda(
      grade((_m, linha) => (linha % 2 ? { fold: 0.3, call: 0.7, raise: 0 } : { fold: 0.4, call: 0.6, raise: 0 })),
    )
    expect(temBorda(niveis)).toBe(false)
  })
  test('na grade, AKs é vizinha de KK (limitação aceita)', () => {
    const niveis = niveisDeBorda(grade((m) => (m === 'KK' ? RAISE : FOLD)))
    expect(niveis['AKs']).toBe(1)
  })
})

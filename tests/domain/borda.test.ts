import { describe, expect, test } from 'vitest'
import { maosAteNivel, niveisDeBorda, temBorda, vizinhasDeFamilia } from '../../src/domain/borda.ts'
import { RANKS, TODAS_AS_MAOS, celulaDaMao, type Mao } from '../../src/domain/maos.ts'
import type { Frequencias, Grade } from '../../src/domain/spot.ts'
import { btnOpen } from './ajuda.ts'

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

const vizinhas = (m: Mao) => vizinhasDeFamilia(m).sort()

describe('vizinhas de família: só na mesma linha da notação, a um degrau', () => {
  test('T8s: T9s e T7s (mesma carta alta, kicker vizinho), J9s e 97s (mesmo espaço entre as cartas)', () =>
    expect(vizinhas('T8s')).toEqual(['97s', 'J9s', 'T7s', 'T9s']))
  test('T8o: T9o e T7o (kicker vizinho), J9o e 97o (mesmo espaço)', () =>
    expect(vizinhas('T8o')).toEqual(['97o', 'J9o', 'T7o', 'T9o']))
  test('T9s: T8s, e no mesmo espaço JTs e 98s; TT não, porque par só é vizinho de par', () =>
    expect(vizinhas('T9s')).toEqual(['98s', 'JTs', 'T8s']))
  test('99: só TT e 88', () => expect(vizinhas('99')).toEqual(['88', 'TT']))
  test('AA: só KK', () => expect(vizinhas('AA')).toEqual(['KK']))
  test('AKs: AQs e KQs; AKo: AQo e KQo', () => {
    expect(vizinhas('AKs')).toEqual(['AQs', 'KQs'])
    expect(vizinhas('AKo')).toEqual(['AQo', 'KQo'])
  })
  test('A2s: só A3s (não há outra mão com o mesmo espaço)', () => expect(vizinhas('A2s')).toEqual(['A3s']))
  test('K8s e Q8s não são vizinhas: mesmo kicker, carta alta diferente', () =>
    expect(vizinhas('K8s')).not.toContain('Q8s'))
  test('T8s e T8o não são vizinhas: suited só é vizinha de suited', () =>
    expect(vizinhas('T8s')).not.toContain('T8o'))
  test('T6s não é vizinha de 97s, e T8o não é vizinha de 99, mesmo encostadas na grade', () => {
    expect(vizinhas('T6s')).not.toContain('97s')
    expect(vizinhas('T8o')).not.toContain('99')
  })
})

describe('exemplos do open do SB (grade pequena montada no teste)', () => {
  test('T8s open e T7s fold: T6s fica no nível 2, mesmo com 97s abrindo', () => {
    const n = btnOpen('T8s+, 97s+').niveis
    expect([n['T8s'], n['T7s'], n['T6s']]).toEqual([1, 1, 2])
  })
  test('JTo open e T9o fold: T9o é nível 1 e T8o é nível 2, mesmo com 99 abrindo', () => {
    const n = btnOpen('JTo, 22+').niveis
    expect([n['T9o'], n['T8o']]).toEqual([1, 2])
  })
  test('T9s open: 98s é nível 1 (mesmo espaço, um degrau abaixo)', () => {
    const n = btnOpen('T9s').niveis
    expect([n['98s'], n['T8s']]).toEqual([1, 1])
  })
  test('só K8s abre: Q8s fica no nível 2, não é vizinha de K8s', () =>
    expect(btnOpen('K8s').niveis['Q8s']).toBe(2))
})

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
  test('T6s mista e as 4 vizinhas de família (T7s, T5s, J7s, 95s) são nível 1, e mais nenhuma mão', () => {
    expect(maosAteNivel(niveis, 1).sort()).toEqual(['95s', 'J7s', 'T5s', 'T6s', 'T7s'])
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
  test('só KK abre: AA, KK e QQ são borda, e AKs não (par só é vizinho de par)', () => {
    const niveis = niveisDeBorda(grade((m) => (m === 'KK' ? RAISE : FOLD)))
    expect([niveis['AA'], niveis['KK'], niveis['QQ']]).toEqual([1, 1, 1])
    expect(niveis['AKs']).toBeNull()
  })
  test('mão que não chega a nenhuma borda fica sem nível: com 99+ abrindo, 72o não tem nível', () =>
    expect(btnOpen('99+').niveis['72o']).toBeNull())
})

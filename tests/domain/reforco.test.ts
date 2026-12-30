import { describe, expect, test } from 'vitest'
import { familiaDaMao } from '../../src/domain/familias.ts'
import { leaks } from '../../src/domain/leaks.ts'
import type { Mao } from '../../src/domain/maos.ts'
import { gruposDeLeaks, maosDoReforcoDe, nomeDoLado, reforcoGeral } from '../../src/domain/reforco.ts'
import { criarSorteador } from '../../src/domain/sorteio.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { bbVsUtg, btnOpen, jogar, noDia, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A6s, KJs-K9s, KQs, AQo-ATo, KQo-KJo, QJo' })
const btn = btnOpen('22+, A2s+, K9o+, QTo+')
const treino = (spot: typeof bb, ...maos: [Mao, IdAcao][]) => sessaoDe('desafio', spot.id, 1, noDia(1, jogar(spot, ...maos)))
const grupos = (...sessoes: ReturnType<typeof treino>[]) => gruposDeLeaks(leaks(sessoes, [bb, btn]).abertos)

/** Folda Ax e Kx offsuit no BTN, e joga offsuit baixas. */
const noBtn = treino(btn, ...vezes(3, 'A9o', 'fold'), ...vezes(3, 'A5s', 'fold'), ...vezes(4, 'K9o', 'fold'), ...vezes(3, '72o', 'raise'))

describe('leaks parecidos num grupo só', () => {
  test('mesmo spot e mesmo lado: um grupo com as famílias dentro, a maior primeiro', () => {
    const doBtn = grupos(noBtn)
    const fold = doBtn.find((g) => g.direcao === 'tight')!
    expect(fold.leaks.map((l) => l.familia).toSorted()).toEqual(['Ax suited', 'Kx offsuit'])
    expect(fold.leaks[0]!.errosPor100).toBeGreaterThanOrEqual(fold.leaks[1]!.errosPor100)
    expect(fold.errosPor100).toBeCloseTo(fold.leaks[0]!.errosPor100 + fold.leaks[1]!.errosPor100)
    expect(nomeDoLado(fold.direcao)).toBe('fold demais')
  })
  test('foldar demais e jogar demais no mesmo spot são dois grupos', () =>
    expect(grupos(noBtn).map((g) => g.direcao).toSorted()).toEqual(['loose', 'tight']))
  test('o mesmo lado em outro spot é outro grupo', () =>
    expect(new Set(grupos(noBtn, treino(bb, ...vezes(3, 'KJo', 'fold'))).filter((g) => g.direcao === 'tight').map((g) => g.spot)).size).toBe(2))
  test('a barra do grupo soma os acertos de todas as famílias', () => {
    const [g] = grupos(treino(bb, ...vezes(3, 'KJo', 'fold'), ...vezes(4, 'KQo', 'call')))
    expect(g!.cheia).toBeCloseTo(4 / 9)
  })
  test('reforçar uma família são 15 mãos; várias, 20', () => {
    const { leaks: ls } = grupos(noBtn).find((g) => g.direcao === 'tight')!
    expect([maosDoReforcoDe(ls.slice(0, 1)), maosDoReforcoDe(ls)]).toEqual([15, 20])
  })
})

describe('um pouco de tudo', () => {
  test('20 mãos sem repetir: metade dos leaks, metade da borda de cada spot', () => {
    const gs = grupos(noBtn)
    const fila = reforcoGeral(gs, [bb, btn], criarSorteador(3))
    expect(fila).toHaveLength(20)
    expect(new Set(fila.map((m) => m.spot + m.mao)).size).toBe(20)
    const dosLeaks = new Set(gs.flatMap((g) => g.leaks.map((l) => l.familia)))
    expect(fila.filter((m) => m.spot === btn.id && dosLeaks.has(familiaDaMao(m.mao))).length).toBeGreaterThanOrEqual(10)
    expect(fila.filter((m) => m.spot === bb.id)).toHaveLength(5)
  })
  test('sem leak nenhum, tudo vem da borda, dividido entre os spots', () => {
    const fila = reforcoGeral([], [bb, btn], criarSorteador(1))
    expect(fila.filter((m) => m.spot === bb.id)).toHaveLength(10)
  })
  test('leak de spot que não está na lista fica de fora', () =>
    expect(reforcoGeral(grupos(noBtn), [bb], criarSorteador(1)).every((m) => m.spot === bb.id)).toBe(true))
  test('a mesma semente dá as mesmas mãos', () =>
    expect(reforcoGeral(grupos(noBtn), [bb, btn], criarSorteador(9))).toEqual(reforcoGeral(grupos(noBtn), [bb, btn], criarSorteador(9))))
})

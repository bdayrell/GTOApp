import { describe, expect, test } from 'vitest'
import { maosParaRever, repetirMaisTarde } from '../../src/domain/rever.ts'
import { bbVsUtg, btnOpen, jogar, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('estudar os erros', () => {
  test('só as mãos erradas, cada uma no seu spot, a mais errada primeiro', () => {
    const ds = [...jogar(bb, ['AA', 'call'], ['JJ', 'call'], ['72o', 'fold']), ...jogar(btn, ...vezes(2, 'AA', 'fold'))]
    expect(maosParaRever(ds)).toEqual([{ spot: 'btn-open', mao: 'AA' }, { spot: 'bb-vs-utg', mao: 'AA' }])
  })
  test('errou KK e depois acertou 2 seguidas: KK sai; com 1 acerto, continua', () => {
    expect(maosParaRever(jogar(btn, ['KK', 'fold'], ['KK', 'raise'], ['KK', 'raise']))).toEqual([])
    expect(maosParaRever(jogar(btn, ['KK', 'fold'], ['KK', 'raise']))).toHaveLength(1)
  })
  test('sem erro não há o que rever', () => expect(maosParaRever(jogar(btn, ['AA', 'raise']))).toEqual([]))
})

describe('errou de novo no estudo dos erros', () => {
  const fila = ['AA', 'KK', 'QQ', 'JJ'].map((mao) => ({ mao }))
  const maos = (l: { mao: string }[]) => l.map((x) => x.mao)
  test('AA volta depois de mais duas mãos', () =>
    expect(maos(repetirMaisTarde(fila, 1))).toEqual(['AA', 'KK', 'QQ', 'AA', 'JJ']))
  test('na última mão, volta em seguida', () =>
    expect(maos(repetirMaisTarde(fila, 4))).toEqual(['AA', 'KK', 'QQ', 'JJ', 'JJ']))
  test('a repetida é uma mão nova para a tela, não a mesma', () => {
    const nova = repetirMaisTarde(fila, 4)
    expect(nova[4]).not.toBe(nova[3])
  })
})

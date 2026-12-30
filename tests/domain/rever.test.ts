import { describe, expect, test } from 'vitest'
import { maosDoReforco, maosParaRever, repetirMaisTarde } from '../../src/domain/rever.ts'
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

describe('poucos erros: o estudo se completa até 8 mãos', () => {
  const misto = bbVsUtg({ raise: 'QQ+, A5s:0.3, A4s:0.2, KJs:0.4', call: 'JJ-22, A5s:0.7, A4s:0.8, KJs:0.6' })
  const aceitas = jogar(misto, ['A5s', 'raise'], ['A4s', 'raise'], ['KJs', 'raise'])
  const lento = (mao: string, ms: number) => ({ ...jogar(misto, [mao, 'call'])[0]!, lento: true, ms })
  const maos = (l: { mao: string }[]) => l.map((m) => m.mao)
  test('1 erro, 3bet com A5s (30% no range) e A4s (20%), 77 em 6 s e 66 em 9 s: erro, aceitas da mais rara à menos, lentas', () =>
    expect(maos(maosDoReforco([...jogar(misto, ['JJ', 'fold']), ...aceitas, lento('77', 6000), lento('66', 9000)]))).toEqual(['JJ', 'A4s', 'A5s', '66', '77']))
  test('3bet com KJs, que o range usa em 40% das vezes, não entra: isso é misturar certo', () =>
    expect(maos(maosDoReforco(aceitas))).not.toContain('KJs'))
  test('com 8 erros, só os erros', () => {
    const erros = ['22', '33', '44', '55', '66', '77', '88', '99'].map((m): [string, 'fold'] => [m, 'fold'])
    expect(maosDoReforco([...jogar(misto, ...erros), ...aceitas])).toHaveLength(8)
  })
  test('tudo certo e rápido: não há o que rever', () => expect(maosDoReforco(jogar(misto, ['AA', 'raise']))).toEqual([]))
})

import { describe, expect, test } from 'vitest'
import { leaks } from '../../src/domain/leaks.ts'
import type { Mao } from '../../src/domain/maos.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { bbVsUtg, btnOpen, comRange, jogar, noDia, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A6s, KJs-K9s, KQs, AQo-ATo, KQo-KJo, QJo' })
const btn = btnOpen('22+, A2s+, K9o+, QTo+')

const treino = (dia: number, spot: SpotDeTreino, ...maos: [Mao, IdAcao][]): SessaoSalva =>
  sessaoDe('desafio', `d${dia}`, dia, noDia(dia, jogar(spot, ...maos)))
const abertos = (...sessoes: SessaoSalva[]) => leaks(sessoes, [bb, btn]).abertos
const fechados = (...sessoes: SessaoSalva[]) => leaks(sessoes, [bb, btn]).fechados

describe('quando um erro vira leak', () => {
  test('2 erros não viram leak, nem em 2 mãos', () =>
    expect(abertos(treino(1, bb, ['KQo', 'fold'], ['KJo', 'fold']))).toEqual([]))
  test('3 erros em 10 viram: "Você folda broadways offsuit demais"', () => {
    const [l, ...resto] = abertos(treino(1, bb, ...vezes(7, 'KQo', 'call'), ...vezes(3, 'KJo', 'fold')))
    expect(resto).toEqual([])
    expect(l).toMatchObject({ spot: 'bb-vs-utg', familia: 'broadways offsuit', direcao: 'tight', recente: { erros: 3, maos: 10, parcela: 0.3 } })
    expect([l!.familia, l!.direcao]).toEqual(['broadways offsuit', 'tight'])
  })
  test('3 erros espalhados em 16 mãos não viram; em 15 viram', () => {
    const com = (acertos: number) => abertos(treino(1, bb, ['KJo', 'fold'], ...vezes(acertos, 'KQo', 'call'), ...vezes(2, 'KJo', 'fold')))
    expect(com(13)).toHaveLength(0)
    expect(com(12)).toHaveLength(1)
  })
  test('erros espalhados em famílias diferentes não viram leak', () =>
    expect(abertos(treino(1, bb, ['KQo', 'fold'], ['ATs', 'fold'], ['99', 'fold']))).toEqual([]))
  test('no estudo os mesmos erros também viram leak, a não ser com o range aberto', () => {
    const erros = noDia(1, jogar(bb, ...vezes(5, 'KJo', 'fold')))
    expect(abertos(sessaoDe('estudo', 'e', 1, erros))).toHaveLength(1)
    expect(abertos(sessaoDe('estudo', 'e', 1, comRange(erros)))).toEqual([])
  })
  test('range editado: erros da versão antiga não viram leak', () => {
    const novo = bbVsUtg({ call: 'KJo' }, 'bb-vs-utg', 2)
    expect(leaks([treino(1, bb, ...vezes(5, 'KJo', 'fold'))], [novo]).abertos).toEqual([])
  })
  test('spot que não existe mais é ignorado', () =>
    expect(leaks([treino(1, bb, ...vezes(5, 'KJo', 'fold'))], [btn]).abertos).toEqual([]))
})

describe('a taxa só conta mãos em que aquele erro era possível', () => {
  test('jogar QTo e JTo que são fold: as broadways que o range joga não entram na conta do loose', () => {
    const [l] = abertos(treino(1, bb, ...vezes(3, 'QTo', 'call'), ['JTo', 'fold'], ...vezes(6, 'KQo', 'call')))
    expect(l).toMatchObject({ direcao: 'loose', recente: { erros: 3, maos: 4 } })
    expect([l!.familia, l!.direcao]).toEqual(['broadways offsuit', 'loose'])
  })
  test('pagar com AKs é passive e aumentar com AQs é aggressive', () => {
    const [passive] = abertos(treino(1, bb, ...vezes(3, 'AKs', 'call')))
    expect([passive!.familia, passive!.direcao]).toEqual(['Ax suited', 'passive'])
    const [aggressive] = abertos(treino(1, bb, ...vezes(3, 'AQs', 'raise')))
    expect([aggressive!.familia, aggressive!.direcao]).toEqual(['Ax suited', 'aggressive'])
  })
})

describe('ordem: erros esperados a cada 100 mãos', () => {
  test('taxa vezes combos: errar metade das 3 broadways offsuit do BB (36 combos) dá 1,4 a cada 100 mãos', () => {
    const [l] = abertos(treino(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'KQo', 'call')))
    expect(l!.errosPor100).toBeCloseTo((0.5 * 36 * 100) / 1326)
  })
  test('offsuit com taxa menor passa na frente de suited com taxa maior, porque aparece mais', () => {
    const l = abertos(treino(1, bb, ...vezes(3, 'KQs', 'fold'), ...vezes(1, 'KJs', 'call'), ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'KQo', 'call')))
    expect(l.map((x) => [x.familia, x.recente.parcela])).toEqual([['broadways offsuit', 0.5], ['broadways suited', 0.75]])
  })
  test('as mesmas mãos dão sempre a mesma lista, com as sessões em qualquer ordem', () => {
    const a = treino(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'ATs', 'fold'))
    const b = treino(2, btn, ...vezes(4, 'K9o', 'fold'))
    expect(leaks([b, a], [btn, bb]).abertos).toEqual(leaks([a, b], [bb, btn]).abertos)
  })
})

describe('o que o leak mostra', () => {
  test('a mão mais errada, e as mãos para estudar são a família na borda, dos dois lados', () => {
    const [l] = abertos(treino(1, bb, ['KQo', 'fold'], ...vezes(2, 'KJo', 'fold')))
    expect(l!.pior).toBe('KJo')
    expect(l!.estudar).toEqual(['KQo', 'KJo', 'QJo', 'KTo', 'QTo', 'JTo'])
  })
  test('erros longe da borda: foldar AA e KK no BTN, sem borda nos pares, ainda dá mãos para estudar', () => {
    const [l] = abertos(treino(1, btn, ...vezes(2, 'AA', 'fold'), ['KK', 'fold']))
    expect(l).toMatchObject({ familia: 'pares altos', errosPor100: 0, estudar: ['AA', 'KK', 'QQ', 'JJ'] })
  })
})

describe('a barra do leak: 9 acertos nas últimas 10 chances, em 2 dias', () => {
  const vicio = treino(1, bb, ...vezes(3, 'KJo', 'fold'))
  const certas = (dia: number, n: number) => treino(dia, bb, ...vezes(n, 'KJo', 'call'))

  test('acabou de abrir: a barra começa vazia', () => expect(abertos(vicio)[0]!.acertos).toBe(0))
  test('4 acertos seguidos: 4 de 9', () => expect(abertos(vicio, certas(2, 4))[0]!.acertos).toBe(4))
  test('5 num dia e 4 no outro: fecha, com a data do último acerto', () => {
    expect(abertos(vicio, certas(2, 5), certas(3, 4))).toEqual([])
    expect(fechados(vicio, certas(2, 5), certas(3, 4))).toMatchObject([
      { spot: 'bb-vs-utg', familia: 'broadways offsuit', direcao: 'tight', em: 3 * 86_400_000 + 43_200_003 },
    ])
  })
  test('9 no mesmo dia: a barra enche, mas falta mostrar em outro dia; um acerto amanhã fecha', () => {
    expect(abertos(vicio, certas(2, 12))[0]).toMatchObject({ acertos: 9, faltaOutroDia: true })
    expect(abertos(vicio, certas(2, 12), certas(3, 1))).toEqual([])
  })
  test('um erro no meio não zera; o segundo faz a barra voltar', () => {
    const ate = (...maos: [Mao, IdAcao][]) => abertos(vicio, treino(2, bb, ...maos))[0]!.acertos
    expect(ate(...vezes(5, 'KJo', 'call'), ['KJo', 'fold'])).toBe(5)
    expect(ate(...vezes(5, 'KJo', 'call'), ['KJo', 'fold'], ...vezes(2, 'KJo', 'call'), ['KJo', 'fold'])).toBe(2)
  })
  test('as mãos do reforço enchem a barra', () => {
    const reforco = { ...certas(2, 5), modo: 'estudo' as const, tipo: 'reforco' as const }
    expect(abertos(vicio, reforco)[0]!.acertos).toBe(5)
  })
  test('fechou e errou de novo: os erros antigos não contam, precisa de 3 novos', () => {
    const volta = (n: number) => abertos(vicio, certas(2, 5), certas(3, 4), treino(4, bb, ...vezes(n, 'KJo', 'fold')))
    expect(volta(2)).toEqual([])
    expect(volta(3)).toHaveLength(1)
  })
  test('nunca foi leak: não aparece entre os fechados', () => expect(fechados(certas(1, 9), certas(2, 9))).toEqual([]))
})

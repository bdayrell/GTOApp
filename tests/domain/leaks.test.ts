import { describe, expect, test } from 'vitest'
import { fraseDoLeak, leaks } from '../../src/domain/leaks.ts'
import type { Mao } from '../../src/domain/maos.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A6s, KJs-K9s, KQs, AQo-ATo, KQo-KJo, QJo' })
const btn = btnOpen('22+, A2s+, K9o+, QTo+')

const desafio = (inicio: number, spot: SpotDeTreino, ...maos: [Mao, IdAcao][]): SessaoSalva =>
  sessaoDe('desafio', `d${inicio}`, inicio, jogar(spot, ...maos))
const abertos = (...sessoes: SessaoSalva[]) => leaks(sessoes, [bb, btn]).abertos
const corrigidos = (...sessoes: SessaoSalva[]) => leaks(sessoes, [bb, btn]).corrigidos

describe('quando um erro vira leak', () => {
  test('2 erros não viram leak, nem em 2 mãos', () =>
    expect(abertos(desafio(1, bb, ['KQo', 'fold'], ['KJo', 'fold']))).toEqual([]))
  test('3 erros em 10 viram: "Você folda broadways offsuit demais"', () => {
    const [l, ...resto] = abertos(desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(7, 'KQo', 'call')))
    expect(resto).toEqual([])
    expect(l).toMatchObject({ spot: 'bb-vs-utg', familia: 'broadways offsuit', direcao: 'tight', total: { erros: 3, maos: 10, parcela: 0.3 } })
    expect(fraseDoLeak(l!)).toBe('Você folda broadways offsuit demais')
  })
  test('3 erros em 16 (19%) não viram; 3 em 15 (20%) viram', () => {
    const com = (acertos: number) => abertos(desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(acertos, 'KQo', 'call')))
    expect(com(13)).toHaveLength(0)
    expect(com(12)).toHaveLength(1)
  })
  test('erros espalhados em famílias diferentes não viram leak', () =>
    expect(abertos(desafio(1, bb, ['KQo', 'fold'], ['ATs', 'fold'], ['99', 'fold']))).toEqual([]))
  test('os mesmos erros num estudo não viram leak', () =>
    expect(abertos(sessaoDe('estudo', 'e', 1, jogar(bb, ...vezes(5, 'KJo', 'fold'))))).toEqual([]))
  test('range editado: erros da versão antiga não viram leak', () => {
    const novo = bbVsUtg({ call: 'KJo' }, 'bb-vs-utg', 2)
    expect(leaks([desafio(1, bb, ...vezes(5, 'KJo', 'fold'))], [novo]).abertos).toEqual([])
  })
  test('spot que não existe mais é ignorado', () =>
    expect(leaks([desafio(1, bb, ...vezes(5, 'KJo', 'fold'))], [btn]).abertos).toEqual([]))
})

describe('a taxa só conta mãos em que aquele erro era possível', () => {
  test('jogar QTo e JTo que são fold: as broadways que o range joga não entram na conta do loose', () => {
    const [l] = abertos(desafio(1, bb, ...vezes(3, 'QTo', 'call'), ['JTo', 'fold'], ...vezes(6, 'KQo', 'call')))
    expect(l).toMatchObject({ direcao: 'loose', total: { erros: 3, maos: 4 } })
    expect(fraseDoLeak(l!)).toBe('Você joga broadways offsuit demais')
  })
  test('pagar com AKs é passive e aumentar com AQs é aggressive', () => {
    const [passive] = abertos(desafio(1, bb, ...vezes(3, 'AKs', 'call')))
    expect(fraseDoLeak(passive!)).toBe('Você só paga com Ax suited')
    const [aggressive] = abertos(desafio(1, bb, ...vezes(3, 'AQs', 'raise')))
    expect(fraseDoLeak(aggressive!)).toBe('Você aumenta Ax suited demais')
  })
})

describe('ordem: erros esperados a cada 100 mãos', () => {
  test('taxa vezes combos: errar metade das 3 broadways offsuit do BB (36 combos) dá 1,4 a cada 100 mãos', () => {
    const [l] = abertos(desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'KQo', 'call')))
    expect(l!.errosPor100).toBeCloseTo((0.5 * 36 * 100) / 1326)
  })
  test('offsuit com taxa menor passa na frente de suited com taxa maior, porque aparece mais', () => {
    const l = abertos(
      desafio(1, bb, ...vezes(3, 'KQs', 'fold'), ...vezes(1, 'KJs', 'call'), ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'KQo', 'call')),
    )
    expect(l.map((x) => [x.familia, x.total.parcela])).toEqual([['broadways offsuit', 0.5], ['broadways suited', 0.75]])
  })
  test('as mesmas mãos dão sempre a mesma lista, com as sessões em qualquer ordem', () => {
    const a = desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(3, 'ATs', 'fold'))
    const b = desafio(2, btn, ...vezes(4, 'K9o', 'fold'))
    expect(leaks([b, a], [btn, bb])).toEqual(leaks([a, b], [bb, btn]))
  })
})

describe('o que o leak mostra', () => {
  test('a mão mais errada, e as mãos para estudar são a família na borda, dos dois lados', () => {
    const [l] = abertos(desafio(1, bb, ['KQo', 'fold'], ...vezes(2, 'KJo', 'fold')))
    expect(l!.pior).toBe('KJo')
    expect(l!.estudar).toEqual(['KQo', 'KJo', 'QJo', 'KTo', 'QTo', 'JTo'])
  })
  test('erros longe da borda: foldar AA e KK no BTN, sem borda nos pares, ainda dá mãos para estudar', () => {
    const [l] = abertos(desafio(1, btn, ...vezes(2, 'AA', 'fold'), ['KK', 'fold']))
    expect(l).toMatchObject({ familia: 'pares altos', errosPor100: 0, estudar: ['AA', 'KK', 'QQ', 'JJ'] })
  })
  test('com 7 mãos avisa que são poucas; com 8 não', () => {
    const com = (n: number) => abertos(desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(n - 3, 'KQo', 'call')))[0]!
    expect(com(7).poucasMaos).toBe(true)
    expect(com(8).poucasMaos).toBe(false)
  })
  test('melhorando: 4 de 5 antes, 2 de 5 agora; ao contrário, piorando', () => {
    const muito = [...vezes(4, 'KJo', 'fold'), ['KQo', 'call']] as [Mao, IdAcao][]
    const pouco = [...vezes(2, 'KJo', 'fold'), ...vezes(3, 'KQo', 'call')]
    expect(abertos(desafio(1, bb, ...muito), desafio(2, bb, ...pouco))[0]).toMatchObject({
      rumo: 'melhorando', antes: { parcela: 0.8 }, agora: { parcela: 0.4 },
    })
    expect(abertos(desafio(1, bb, ...pouco), desafio(2, bb, ...muito))[0]!.rumo).toBe('piorando')
  })
  test('com um desafio só, ou menos de 4 mãos em um dos lados, não diz se melhorou', () => {
    expect(abertos(desafio(1, bb, ...vezes(5, 'KJo', 'fold')))[0]!.rumo).toBeNull()
    expect(abertos(desafio(1, bb, ...vezes(3, 'KJo', 'fold')), desafio(2, bb, ...vezes(5, 'KQo', 'call'), ['KJo', 'fold']))[0]!.rumo).toBeNull()
  })
})

describe('corrigido', () => {
  const vicio = desafio(1, bb, ...vezes(4, 'KJo', 'fold'), ...vezes(4, 'KQo', 'call'))
  test('foldava metade e agora acertou 5 de 5: sai da lista e vai para os corrigidos', () => {
    const depois = desafio(2, bb, ...vezes(5, 'KJo', 'call'))
    expect(abertos(vicio, depois)).toEqual([])
    expect(corrigidos(vicio, depois)).toMatchObject([{ familia: 'broadways offsuit', direcao: 'tight', antes: { parcela: 0.5 }, agora: { parcela: 0 } }])
  })
  test('acertou só 4 de 4: ainda é cedo, continua na lista', () => {
    const depois = desafio(2, bb, ...vezes(4, 'KJo', 'call'))
    expect(abertos(vicio, depois)).toHaveLength(1)
    expect(corrigidos(vicio, depois)).toEqual([])
  })
  test('errou 1 de 10 agora (10%): ainda não está corrigido', () =>
    expect(corrigidos(vicio, desafio(2, bb, ['KJo', 'fold'], ...vezes(9, 'KJo', 'call')))).toEqual([]))
  test('nunca foi leak (3 erros em 40): não aparece como corrigido', () => {
    const raro = desafio(1, bb, ...vezes(3, 'KJo', 'fold'), ...vezes(37, 'KQo', 'call'))
    expect(corrigidos(raro, desafio(2, bb, ...vezes(5, 'KJo', 'call')))).toEqual([])
  })
})

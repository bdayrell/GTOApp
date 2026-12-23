import { describe, expect, test } from 'vitest'
import { combosDaMao } from '../../src/domain/maos.ts'
import { criarSorteador, sortearMao, spotsSemBorda, type ModoDeSorteio } from '../../src/domain/sorteio.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A2s, KQs' })
const btn = btnOpen('22+, A2s+, KTo+')
const facil: ModoDeSorteio = { tipo: 'facil' }
const dificil = (n: number): ModoDeSorteio => ({ tipo: 'dificil', n })

function sortearVarias(quantas: number, modo: ModoDeSorteio, spots = [bb], semente = 1) {
  const aleatorio = criarSorteador(semente)
  return Array.from({ length: quantas }, () => sortearMao(spots, modo, aleatorio))
}

describe('modo fácil', () => {
  const cem_mil = sortearVarias(100_000, facil)
  const parcela = (serve: (mao: string) => boolean) => cem_mil.filter((s) => serve(s.mao)).length / cem_mil.length

  test('em 100 mil sorteios, pares saem perto de 5.9% (78 de 1326 combos)', () => {
    expect(parcela((m) => m.length === 2)).toBeGreaterThan(0.055)
    expect(parcela((m) => m.length === 2)).toBeLessThan(0.063)
  })
  test('suited saem perto de 23.5% e offsuit perto de 70.6%', () => {
    expect(parcela((m) => m.endsWith('s'))).toBeCloseTo(0.235, 1)
    expect(parcela((m) => m.endsWith('o'))).toBeCloseTo(0.706, 1)
  })
  test('todas as 169 mãos aparecem, inclusive folds triviais como 72o', () =>
    expect(new Set(cem_mil.map((s) => s.mao)).size).toBe(169))
})

describe('modo difícil', () => {
  test.each([1, 2, 3])('N=%i nunca sorteia mão acima do nível N', (n) => {
    for (const { mao } of sortearVarias(20_000, dificil(n))) expect(bb.niveis[mao]!).toBeLessThanOrEqual(n)
  })
  test('todas as mãos da faixa têm o mesmo peso: AA sai tanto quanto AKo', () => {
    const maos = sortearVarias(100_000, dificil(2)).map((s) => s.mao)
    const naFaixa = Object.values(bb.niveis).filter((n) => n! <= 2).length
    const contar = (m: string) => maos.filter((x) => x === m).length / maos.length
    expect(new Set(maos).size).toBe(naFaixa)
    expect(contar('QQ')).toBeCloseTo(1 / naFaixa, 2)
    expect(contar('AKo')).toBeCloseTo(1 / naFaixa, 2)
  })
  test('range 100% fold não tem borda: o app sabe dizer qual spot impede o modo difícil', () => {
    const soFold = bbVsUtg({}, 'so-fold')
    expect(spotsSemBorda([bb, soFold]).map((s) => s.id)).toEqual(['so-fold'])
    expect(() => sortearVarias(1, dificil(2), [soFold])).toThrow(/borda/)
  })
})

describe('cartas e semente', () => {
  test('as cartas sorteadas são sempre um combo da mão', () => {
    for (const { mao, cartas } of sortearVarias(2_000, facil)) expect(combosDaMao(mao)).toContainEqual(cartas)
  })
  test('a mesma semente dá a mesma sequência de mãos', () => {
    expect(sortearVarias(50, facil, [bb, btn], 7)).toEqual(sortearVarias(50, facil, [bb, btn], 7))
    expect(sortearVarias(50, facil, [bb, btn], 7)).not.toEqual(sortearVarias(50, facil, [bb, btn], 8))
  })
  test('com dois spots escolhidos, cada um sai perto de metade das vezes', () => {
    const doBtn = sortearVarias(20_000, facil, [bb, btn]).filter((s) => s.spot === 'btn-open').length
    expect(doBtn / 20_000).toBeCloseTo(0.5, 1)
  })
})

describe('treinar estas mãos', () => {
  test('só sorteia mãos da lista, com cartas daquela mão', () => {
    const lista = ['KK', 'A5s', 'T8o']
    const sorteios = sortearVarias(500, { tipo: 'maos', maos: lista })
    expect(new Set(sorteios.map((s) => s.mao))).toEqual(new Set(lista))
    for (const s of sorteios) expect(combosDaMao(s.mao)).toContainEqual(s.cartas)
  })
})

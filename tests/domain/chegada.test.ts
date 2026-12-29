import { describe, expect, test } from 'vitest'
import { sortearDesafio } from '../../src/domain/desafio.ts'
import { maosDaDificuldade } from '../../src/domain/dificuldade.ts'
import { leaks } from '../../src/domain/leaks.ts'
import { larguraDoRange } from '../../src/domain/range-em-texto.ts'
import { criarSorteador, sortearMao } from '../../src/domain/sorteio.ts'
import { chegadaDe, prepararSpot, type SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import { carregarSpots } from '../../src/domain/spot.ts'
import { jogar, sessaoDe, vezes } from './ajuda.ts'

const simplify = { minFreq: 0.15, maxFreq: 0.85 }

function arquivo(id: string, hero: string, range: { raise?: string; call?: string }, extra: object = {}) {
  return {
    arquivo: `${id}.yaml`,
    conteudo: {
      id,
      name: id,
      format: 'cash-6max',
      stackBB: 100,
      ante: 0,
      hero,
      history: [],
      actions: [{ id: 'fold' }, { id: 'call' }, { id: 'raise' }],
      default: 'fold',
      range,
      source: 'teste',
      version: 1,
      ...extra,
    },
  }
}

/** Um open do UTG curto e a resposta ao 3bet: só chega nela quem deu open. */
function vs3bet(open: string, range: { raise?: string; call?: string }): SpotDeTreino {
  const spots = carregarSpots([
    arquivo('utg-open', 'UTG', { raise: open }),
    arquivo('utg-vs-3bet', 'UTG', range, { reach: 'utg-open' }),
  ])
  return prepararSpot(spots[1]!, { simplify })
}

const OPEN = 'QQ+, AKs, AKo, A5s:0.5, KQs:0.9, 76s:0.1'
const spot = vs3bet(OPEN, { raise: 'KK+', call: 'QQ, AKs, AKo' })

describe('com que mãos você chega no spot', () => {
  test('o que você aumentou no open chega; o que você foldou não chega', () => {
    expect(chegadaDe(spot, 'AA')).toBe(1)
    expect(chegadaDe(spot, '72o')).toBe(0)
  })
  test('a frequência do open é simplificada como qualquer range: 90% vira 100%, 10% vira 0', () => {
    expect(chegadaDe(spot, 'KQs')).toBe(1)
    expect(chegadaDe(spot, '76s')).toBe(0)
    expect(chegadaDe(spot, 'A5s')).toBe(0.5)
  })
  test('spot sem "reach": chega qualquer mão', () => {
    const [open] = carregarSpots([arquivo('utg-open', 'UTG', { raise: OPEN })])
    expect(chegadaDe(prepararSpot(open!, { simplify }), '72o')).toBe(1)
  })
  test('"reach" para um spot que não existe é erro, com o nome do arquivo', () =>
    expect(() => carregarSpots([arquivo('a', 'UTG', {}, { reach: 'nao-existe' })])).toThrow(/a\.yaml.*nao-existe/))
  test('"reach" para o spot de outra posição é erro', () =>
    expect(() => carregarSpots([arquivo('co-open', 'CO', { raise: 'AA' }), arquivo('a', 'UTG', {}, { reach: 'co-open' })])).toThrow(
      /outra posição/,
    ))
})

describe('mão que você não abre fica fora do treino', () => {
  test('no Easy, só saem mãos do open, e A5s (aberta metade das vezes) sai com metade do peso', () => {
    const aleatorio = criarSorteador(1)
    const maos = Array.from({ length: 50_000 }, () => sortearMao([spot], { tipo: 'facil' }, aleatorio).mao)
    expect([...new Set(maos)].sort()).toEqual(['A5s', 'AA', 'AKo', 'AKs', 'KK', 'KQs', 'QQ'])
    const parcela = (m: string) => maos.filter((x) => x === m).length / maos.length
    // Combos que chegam: AA, KK e QQ 6 cada, AKs 4, AKo 12, KQs 4, A5s 2 = 40.
    expect(parcela('AKs')).toBeCloseTo(4 / 40, 1)
    expect(parcela('A5s')).toBeCloseTo(2 / 40, 2)
  })
  test('o desafio Easy também só sorteia mãos do open', () => {
    const maos = sortearDesafio([spot], criarSorteador(1), 40, 0).map((m) => m.mao)
    for (const mao of maos) expect(chegadaDe(spot, mao), mao).toBeGreaterThan(0)
    expect(maosDaDificuldade(spot.niveis, 0, spot.chegada)).toHaveLength(7)
  })
  test('não conta como vizinha na borda: AJs, que você não abre, não faz de AQs uma borda', () => {
    // Paga tudo o que abriu: AJs, que seria o fold ao lado de AQs, nunca chega.
    const s = vs3bet('AKs, AQs, KQs', { call: 'AKs, AQs, KQs' })
    expect(s.niveis['AQs']).toBeNull()
    expect(s.niveis['AJs']).toBeNull()
    expect(s.niveis['KQs']).toBeNull()
  })
  test('o "Joga X% das mãos" é sobre as mãos com que você chega', () => {
    // Joga KK+, QQ, AKs e AKo: 34 dos 40 combos do open.
    expect(larguraDoRange(spot)).toBeCloseTo(34 / 40)
  })
  test('o estudo de um leak não chama mão que você não abre', () => {
    const s = vs3bet('AKo, AQo, AJo', { call: 'AKo, AQo' })
    const desafio = sessaoDe('desafio', 'd', 1, jogar(s, ...vezes(3, 'AJo', 'call')))
    const [leak] = leaks([desafio], [s]).abertos
    expect(leak!.estudar.length).toBeGreaterThan(0)
    for (const mao of leak!.estudar) expect(chegadaDe(s, mao), mao).toBeGreaterThan(0)
  })
})

import { describe, expect, test } from 'vitest'
import { perfilDaSerra } from '../../src/domain/serra.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

describe('serra: a altura é o quanto o range joga cada mão', () => {
  const btn = btnOpen('KK+, AKs, A2o:0.5')
  const serra = perfilDaSerra([btn])
  test('13 cristas (linhas da grade) com 13 pontos cada', () => {
    expect(serra).toHaveLength(13)
    for (const crista of serra) expect(crista).toHaveLength(13)
  })
  test('AA e AKs no topo, AQs no chão, A2o na metade', () => {
    expect(serra[0]!.slice(0, 3)).toEqual([1, 1, 0])
    expect(serra[12]![0]).toBe(0.5)
  })
  test('call conta como jogar, igual a raise', () =>
    expect(perfilDaSerra([bbVsUtg({ raise: 'AA', call: 'KK' })])[1]![1]).toBe(1))
  test('vários spots: a média. AA em um de dois spots fica na metade', () =>
    expect(perfilDaSerra([btnOpen('AA'), btnOpen('KK', 'outro')])[0]![0]).toBe(0.5))
  test('nenhum spot: serra plana', () => expect(perfilDaSerra([]).flat()).toEqual(Array(169).fill(0)))
})

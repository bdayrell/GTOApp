import { describe, expect, test } from 'vitest'
import { daMesmaDificuldadeDoUltimo, DIFICULDADES, maosDaDificuldade } from '../../src/domain/dificuldade.ts'
import { btnOpen } from './ajuda.ts'

const btn = btnOpen('22+, A2s+, K9o+, T8s+')

describe('dificuldades', () => {
  test('da mais fácil para a mais difícil, cada uma sorteia menos mãos', () => {
    expect(DIFICULDADES.map((d) => d.nome)).toEqual(['Easy', 'Medium', 'Hard', 'Insane'])
    const quantas = DIFICULDADES.map((d) => maosDaDificuldade(btn.niveis, d.valor).length)
    expect(quantas[0]).toBe(169)
    expect(quantas).toEqual([...quantas].sort((a, b) => b - a))
    expect(new Set(quantas).size).toBe(4)
  })
  test('K9o open e K8o fold: as duas caem no Insane; 72o só no Easy', () => {
    const cai = (n: number, mao: string) => maosDaDificuldade(btn.niveis, n).includes(mao)
    expect([cai(1, 'K9o'), cai(1, 'K8o')]).toEqual([true, true])
    expect([cai(3, '72o'), cai(0, '72o')]).toEqual([false, true])
  })
})

test('só entram na conta os desafios na dificuldade do mais novo; o antigo, sem dificuldade guardada, é Hard', () => {
  const antigo = { id: 'antigo', inicio: 1 }
  const easy = { id: 'easy', inicio: 2, n: 0 }
  const hard = { id: 'hard', inicio: 3, n: 2 }
  const ids = (l: { id: string }[]) => l.map((s) => s.id)
  expect(ids(daMesmaDificuldadeDoUltimo([hard, easy, antigo]))).toEqual(['hard', 'antigo'])
  expect(ids(daMesmaDificuldadeDoUltimo([antigo, easy]))).toEqual(['easy'])
  expect(daMesmaDificuldadeDoUltimo([])).toEqual([])
})

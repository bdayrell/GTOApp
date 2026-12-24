import { describe, expect, test } from 'vitest'
import {
  CHAVE_PREFERENCIAS,
  gravarPreferencias,
  lerPreferencias,
  type Preferencias,
} from '../../src/storage/preferencias.ts'

const padrao: Preferencias = {
  spots: null,
  tipo: 'facil',
  n: 2,
  total: 25,
  correcao: 'mao',
  avancar: true,
  rangeAberto: false,
  gestos: true,
  vibrar: true,
  nome: '',
}

function deposito(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  }
}

describe('última configuração da tela inicial', () => {
  test('primeira abertura: tudo no padrão (todos os spots, modo fácil, 25 mãos)', () =>
    expect(lerPreferencias(deposito(), padrao)).toEqual(padrao))
  test('o que foi gravado volta igual: 1 spot, difícil N=3, 50 mãos, modo prova, range aberto, sem arrastar nem vibrar', () => {
    const d = deposito()
    const escolha: Preferencias = {
      spots: ['sb-rfi'],
      tipo: 'dificil',
      n: 3,
      total: 50,
      correcao: 'fim',
      avancar: false,
      rangeAberto: true,
      gestos: false,
      vibrar: false,
      nome: 'Bruno',
    }
    gravarPreferencias(d, escolha)
    expect(lerPreferencias(d, padrao)).toEqual(escolha)
  })
  test('campo estragado volta ao padrão sem perder os outros', () => {
    const d = deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify({ tipo: 'impossivel', n: 3 }) })
    expect(lerPreferencias(d, padrao)).toEqual({ ...padrao, n: 3 })
  })
  test('preferências salvas antes do redesign: arrastar e vibrar entram ligados, sem nome, e o resto fica', () => {
    const { gestos: _g, vibrar: _v, nome: _n, ...antigas } = { ...padrao, total: 50 }
    const d = deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify(antigas) })
    expect(lerPreferencias(d, padrao)).toEqual({ ...padrao, total: 50 })
  })
  test('texto ilegível: tudo no padrão', () =>
    expect(lerPreferencias(deposito({ [CHAVE_PREFERENCIAS]: '{quebrado' }), padrao)).toEqual(padrao))
})

import { describe, expect, test } from 'vitest'
import {
  CHAVE_PREFERENCIAS,
  gravarPreferencias,
  lerPreferencias,
  type Preferencias,
} from '../../src/storage/preferencias.ts'

const padrao: Preferencias = {
  modo: 'estudo',
  spots: null,
  escolhidos: [],
  tipo: 'facil',
  n: 2,
  total: 25,
  avancar: true,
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
  test('primeira abertura: tudo no padrão (Estudo, todos os spots, Fácil, 25 mãos)', () =>
    expect(lerPreferencias(deposito(), padrao)).toEqual(padrao))
  test('o que foi gravado volta igual: 1 spot, difícil N=3, 50 mãos, modo Desafio, sem arrastar nem vibrar', () => {
    const d = deposito()
    const escolha: Preferencias = {
      modo: 'desafio',
      spots: ['sb-rfi'],
      escolhidos: ['sb-rfi', 'btn-rfi'],
      tipo: 'dificil',
      n: 3,
      total: 50,
      avancar: false,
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
  test('preferências salvas antes do redesign: abre no Estudo, arrastar e vibrar ligados, sem nome, e o resto fica', () => {
    const { modo: _m, escolhidos: _e, gestos: _g, vibrar: _v, nome: _n, ...resto } = { ...padrao, total: 50 }
    const antigas = { ...resto, correcao: 'fim' }
    const d = deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify(antigas) })
    expect(lerPreferencias(d, padrao)).toEqual({ ...padrao, total: 50 })
  })
  test('quem já treinava 2 de 3 spots abre com eles em "spots escolhidos"', () => {
    const d = deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify({ spots: ['sb-rfi', 'btn-rfi'] }) })
    expect(lerPreferencias(d, padrao).escolhidos).toEqual(['sb-rfi', 'btn-rfi'])
  })
  test('o "range aberto" que o app guardava antes é ignorado: toda mão começa sem o range', () => {
    const d = deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify({ rangeAberto: true, n: 1 }) })
    expect(lerPreferencias(d, padrao)).toEqual({ ...padrao, n: 1 })
  })
  test('texto ilegível: tudo no padrão', () =>
    expect(lerPreferencias(deposito({ [CHAVE_PREFERENCIAS]: '{quebrado' }), padrao)).toEqual(padrao))
})

import { describe, expect, test } from 'vitest'
import {
  CHAVE_PREFERENCIAS,
  gravarPreferencias,
  lerPreferencias,
  type Preferencias,
} from '../../src/storage/preferencias.ts'

const padrao: Preferencias = {
  spots: null,
  dificuldade: 3,
  total: 30,
  avancar: true,
  esperaAcerto: 1000,
  esperaErro: 1300,
  linha: 'erro',
  gestos: true,
  vibrar: true,
  todosAbertos: false,
}

function deposito(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  }
}

const lendo = (salvo: object) => lerPreferencias(deposito({ [CHAVE_PREFERENCIAS]: JSON.stringify(salvo) }), padrao)

describe('última configuração do treino livre', () => {
  test('primeira abertura: tudo no padrão (todos os spots abertos, Medium, 30 mãos)', () => expect(lerPreferencias(deposito(), padrao)).toEqual(padrao))
  test('o que foi gravado volta igual: 1 spot, Insane, até parar, sem arrastar nem vibrar', () => {
    const d = deposito()
    const escolha: Preferencias = {
      spots: ['sb-rfi'],
      dificuldade: 1,
      total: 0,
      avancar: false,
      esperaAcerto: 600,
      esperaErro: 4000,
      linha: 'sempre',
      gestos: false,
      vibrar: false,
      todosAbertos: true,
    }
    gravarPreferencias(d, escolha)
    expect(lerPreferencias(d, padrao)).toEqual(escolha)
  })
  test('campo estragado volta ao padrão sem perder os outros', () => {
    expect(lendo({ dificuldade: 'impossivel', total: 50 })).toEqual({ ...padrao, total: 50 })
    expect(lendo({ dificuldade: 1, spots: [] })).toEqual({ ...padrao, dificuldade: 1 })
  })
  test('espera fora dos limites volta ao padrão', () => expect(lendo({ esperaAcerto: 0, esperaErro: 99_000 })).toEqual(padrao))
  test('texto ilegível: tudo no padrão', () =>
    expect(lerPreferencias(deposito({ [CHAVE_PREFERENCIAS]: '{quebrado' }), padrao)).toEqual(padrao))
})

describe('preferências de quando havia estudo e desafio', () => {
  const antigas = { tipo: 'dificil', n: 1, total: 50, totalDesafio: 100, nDesafio: 2, escolhidos: ['a', 'b'] }
  test('quem jogava desafio fica com a dificuldade e as mãos do desafio', () =>
    expect(lendo({ ...antigas, modo: 'desafio' })).toEqual({ ...padrao, dificuldade: 2, total: 100 }))
  test('quem estudava fica com as do estudo', () => {
    expect(lendo({ ...antigas, modo: 'estudo' })).toEqual({ ...padrao, dificuldade: 1, total: 50 })
    expect(lendo({ ...antigas, modo: 'estudo', tipo: 'facil' })).toEqual({ ...padrao, dificuldade: 0, total: 50 })
  })
  test('25 mãos, que não existe mais, vira 30', () => expect(lendo({ modo: 'estudo', tipo: 'facil', total: 25 })).toEqual({ ...padrao, dificuldade: 0, total: 30 }))
  test('de antes do redesign, sem modo: vale a dificuldade, e o resto entra no padrão', () =>
    expect(lendo({ tipo: 'dificil', n: 2, total: 50, correcao: 'fim', nome: 'Ana', rangeAberto: true })).toEqual({ ...padrao, dificuldade: 2, total: 50 }))
})

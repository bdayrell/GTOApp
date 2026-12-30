import { describe, expect, test } from 'vitest'
import type { Decisao } from '../../src/domain/pontuacao.ts'
import type { PassoVencido, SessaoSalva } from '../../src/domain/progresso.ts'
import {
  CHAVE,
  CHAVE_ILEGIVEL,
  VERSAO_DO_ESQUEMA,
  carregar,
  deListas,
  emListas,
  exportar,
  importar,
  juntar,
  migrar,
  salvar,
  type Deposito,
  type Progresso,
} from '../../src/storage/progresso.ts'

const decisao = (mao: string, em = 1): Decisao => ({
  spot: 'bb-vs-utg', versao: 1, mao, acao: 'fold', esperada: 'call', nota: 'erro', gravidade: 'marginal', lento: false, ms: 900, em,
})
const sessao = (id: string, ...maos: string[]): SessaoSalva => ({ id, inicio: 1, modo: 'estudo', decisoes: maos.map((m) => decisao(m)) })

const passo = (spot: string, nome: string, em = 1): PassoVencido => ({ id: `${spot}/${nome}`, spot, passo: nome, em, sessao: 'a' })
const progresso = (...sessoes: SessaoSalva[]): Progresso => ({ sessoes, passos: [] })

function deposito(inicial: Record<string, string> = {}): Deposito & { dados: Map<string, string> } {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    getItem: (k) => dados.get(k) ?? null,
    setItem: (k, v) => void dados.set(k, v),
    removeItem: (k) => void dados.delete(k),
  }
}

describe('salvar e carregar', () => {
  test('o que foi salvo volta igual', () => {
    const d = deposito()
    salvar(d, progresso(sessao('a', 'KK', 'JJ')))
    expect(carregar(d)).toEqual(progresso(sessao('a', 'KK', 'JJ')))
    expect(JSON.parse(d.dados.get(CHAVE)!).schemaVersion).toBe(VERSAO_DO_ESQUEMA)
  })
  test('primeira abertura: progresso vazio, sem aviso', () => expect(carregar(deposito())).toEqual(progresso()))
  test('dados ilegíveis: começa vazio, avisa, e guarda uma cópia do que havia', () => {
    const d = deposito({ [CHAVE]: '{quebrado' })
    const r = carregar(d)
    expect(r.sessoes).toEqual([])
    expect(r.aviso).toMatch(/não consegui ler/i)
    expect(d.dados.get(CHAVE_ILEGIVEL)).toBe('{quebrado')
  })
})

describe('exportar e importar', () => {
  test('exportar num aparelho e importar em outro limpo traz tudo', () =>
    {
    const tudo = { sessoes: [sessao('a', 'KK')], passos: [passo('btn', 'base'), passo('btn', 'subida', 2)] }
    expect(importar(exportar(tudo))).toEqual(tudo)
  })
  test('arquivo que não é do app é recusado', () => {
    expect(() => importar('olá')).toThrow(/não é um arquivo de progresso/)
    expect(() => importar('{"schemaVersion":1}')).toThrow(/não é um arquivo de progresso/)
    expect(() => importar('[]')).toThrow(/não é um arquivo de progresso/)
  })
  test('mão que não existe (A10s) é recusada', () =>
    expect(() => importar(exportar(progresso(sessao('a', 'A10s'))))).toThrow(/não é um arquivo de progresso/))
  test('arquivo de uma versão mais nova do app pede para atualizar', () => {
    const futuro = exportar(progresso()).replace(`"schemaVersion":${VERSAO_DO_ESQUEMA}`, '"schemaVersion":99')
    expect(() => importar(futuro)).toThrow(/versão mais nova/)
  })
})

describe('juntar', () => {
  test('sessões diferentes se somam, em ordem de data', () => {
    const antiga = { ...sessao('velha', 'AA'), inicio: 0 }
    expect(juntar(progresso(sessao('a', 'KK')), progresso(antiga)).sessoes.map((s) => s.id)).toEqual(['velha', 'a'])
  })
  test('importar o mesmo arquivo duas vezes não duplica', () =>
    expect(juntar(progresso(sessao('a', 'KK')), progresso(sessao('a', 'KK'))).sessoes).toHaveLength(1))
  test('mesma sessão com mais mãos de um lado: fica a mais completa', () => {
    expect(juntar(progresso(sessao('a', 'KK')), progresso(sessao('a', 'KK', 'JJ'))).sessoes[0]!.decisoes).toHaveLength(2)
    expect(juntar(progresso(sessao('a', 'KK', 'JJ')), progresso(sessao('a', 'KK'))).sessoes[0]!.decisoes).toHaveLength(2)
  })
})

test('passo vencido dos dois lados entra uma vez só, com a data em que foi vencido aqui', () => {
  const a = { sessoes: [], passos: [passo('btn', 'base', 5)] }
  const b = { sessoes: [], passos: [passo('btn', 'base', 9), passo('utg', 'base', 7)] }
  expect(juntar(a, b).passos.map((p) => [p.id, p.em])).toEqual([['btn/base', 5], ['utg/base', 7]])
})

describe('as listas do banco', () => {
  test('cada mão vira uma linha que diz de qual sessão é, em que lugar, e volta na ordem', () => {
    const tudo = progresso(sessao('a', 'KK', 'JJ'), sessao('b', 'A5s'))
    const listas = emListas(tudo)
    expect(listas.maos.map((m) => [m.id, m.sessao, m.ordem, m.mao])).toEqual([['a/0', 'a', 0, 'KK'], ['a/1', 'a', 1, 'JJ'], ['b/0', 'b', 0, 'A5s']])
    expect(listas.sessoes[0]).not.toHaveProperty('decisoes')
    expect(deListas({ ...listas, maos: listas.maos.toReversed() })).toEqual(tudo)
  })
  test('mão sem a sessão dela é ignorada', () =>
    expect(deListas({ ...emListas(progresso(sessao('a', 'KK'))), sessoes: [] }).sessoes).toEqual([]))
})

describe('migrações', () => {
  const migracoes = {
    1: (d: Record<string, unknown>) => ({ ...d, b: 1 }),
    2: (d: Record<string, unknown>) => ({ ...d, c: 2 }),
  }
  test('da versão 1 para a 3 passa por todas, na ordem, sem perder dados', () =>
    expect(migrar({ schemaVersion: 1, a: 0 }, migracoes, 3)).toEqual({ schemaVersion: 3, a: 0, b: 1, c: 2 }))
  test('na versão atual não muda nada', () =>
    expect(migrar({ schemaVersion: 3, a: 0 }, migracoes, 3)).toEqual({ schemaVersion: 3, a: 0 }))
  test('falta uma migração no caminho: erro, em vez de dado estragado', () =>
    expect(() => migrar({ schemaVersion: 1 }, {}, 2)).toThrow(/migração/))
  test('progresso da versão 1: "erro de borda" vira erro marginal e "erro grave" vira erro grosseiro', () => {
    const v1 = (gravidade?: string) => ({ ...decisao('KK'), gravidade })
    const antigo = JSON.stringify({
      schemaVersion: 1,
      sessoes: [{ id: 'a', inicio: 1, decisoes: [v1('borda'), v1('grave'), { ...v1(), nota: 'melhor' }] }],
    })
    const [s] = importar(antigo).sessoes
    expect(s!.decisoes.map((d) => d.gravidade)).toEqual(['marginal', 'grosseiro', undefined])
  })
  test('backup da versão 2 importa sem perder mãos, e as sessões antigas entram como desafio', () => {
    const antiga = (id: string, ...maos: string[]) => ({ id, inicio: 1, decisoes: maos.map((m) => decisao(m)) })
    const v2 = JSON.stringify({ schemaVersion: 2, sessoes: [antiga('a', 'KK', 'JJ'), antiga('b', 'A5s')] })
    const { sessoes } = importar(v2)
    expect(sessoes.map((s) => s.modo)).toEqual(['desafio', 'desafio'])
    expect(sessoes.map((s) => s.decisoes)).toEqual([[decisao('KK'), decisao('JJ')], [decisao('A5s')]])
  })
  test('backup da versão 1 passa por todas as migrações sem perder mãos', () => {
    const v1 = { ...decisao('KK'), gravidade: 'grave' }
    const [s] = importar(JSON.stringify({ schemaVersion: 1, sessoes: [{ id: 'a', inicio: 1, decisoes: [v1, v1] }] })).sessoes
    expect(s).toMatchObject({ modo: 'desafio' })
    expect(s!.decisoes.map((d) => [d.mao, d.gravidade])).toEqual([['KK', 'grosseiro'], ['KK', 'grosseiro']])
  })
  test('progresso já salvo no aparelho na versão 2 continua lá ao abrir o app novo', () => {
    const d = deposito({
      [CHAVE]: JSON.stringify({ schemaVersion: 2, sessoes: [{ id: 'a', inicio: 1, decisoes: [decisao('KK')] }] }),
    })
    expect(carregar(d)).toEqual(progresso({ ...sessao('a', 'KK'), modo: 'desafio', tipo: 'livre', total: 30, n: 2 }))
  })
  test('backup da versão 3: o desafio ganha 30 mãos e Hard, que era o único tamanho e a única dificuldade; o estudo não muda', () => {
    const v3 = JSON.stringify({ schemaVersion: 3, sessoes: [sessao('e', 'KK'), { ...sessao('d', 'JJ'), modo: 'desafio' }] })
    expect(importar(v3).sessoes).toEqual([
      { ...sessao('e', 'KK'), tipo: 'livre' },
      { ...sessao('d', 'JJ'), modo: 'desafio', tipo: 'livre', total: 30, n: 2 },
    ])
  })
  test('backup da versão 4: tudo era treino livre, nenhum passo da jornada, e nenhuma mão se perde', () => {
    const v4 = JSON.stringify({ schemaVersion: 4, sessoes: [sessao('e', 'KK', 'JJ')] })
    expect(importar(v4)).toEqual(progresso({ ...sessao('e', 'KK', 'JJ'), tipo: 'livre' }))
  })
})

describe('modo da sessão', () => {
  test('estudo e desafio voltam cada um com o seu modo', () => {
    const sessoes = [sessao('a', 'KK'), { ...sessao('b', 'JJ'), modo: 'desafio' as const }]
    expect(importar(exportar(progresso(...sessoes))).sessoes.map((s) => s.modo)).toEqual(['estudo', 'desafio'])
  })
  test('arquivo da versão atual sem o modo é recusado', () => {
    const semModo = exportar(progresso(sessao('a', 'KK'))).replace(',"modo":"estudo"', '')
    expect(() => importar(semModo)).toThrow(/não é um arquivo de progresso/)
  })
})

import { describe, expect, test } from 'vitest'
import type { Decisao } from '../../src/domain/pontuacao.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'
import {
  CHAVE,
  CHAVE_ILEGIVEL,
  VERSAO_DO_ESQUEMA,
  carregar,
  exportar,
  importar,
  juntar,
  migrar,
  salvar,
  type Deposito,
} from '../../src/storage/progresso.ts'

const decisao = (mao: string, em = 1): Decisao => ({
  spot: 'bb-vs-utg', versao: 1, mao, acao: 'fold', esperada: 'call', nota: 'erro', gravidade: 'marginal', lento: false, ms: 900, em,
})
const sessao = (id: string, ...maos: string[]): SessaoSalva => ({ id, inicio: 1, modo: 'estudo', decisoes: maos.map((m) => decisao(m)) })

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
    salvar(d, [sessao('a', 'KK', 'JJ')])
    expect(carregar(d)).toEqual({ sessoes: [sessao('a', 'KK', 'JJ')] })
    expect(JSON.parse(d.dados.get(CHAVE)!).schemaVersion).toBe(VERSAO_DO_ESQUEMA)
  })
  test('primeira abertura: progresso vazio, sem aviso', () => expect(carregar(deposito())).toEqual({ sessoes: [] }))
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
    expect(importar(exportar([sessao('a', 'KK')]))).toEqual([sessao('a', 'KK')]))
  test('arquivo que não é do app é recusado', () => {
    expect(() => importar('olá')).toThrow(/não é um arquivo de progresso/)
    expect(() => importar('{"schemaVersion":1}')).toThrow(/não é um arquivo de progresso/)
    expect(() => importar('[]')).toThrow(/não é um arquivo de progresso/)
  })
  test('mão que não existe (A10s) é recusada', () =>
    expect(() => importar(exportar([sessao('a', 'A10s')]))).toThrow(/não é um arquivo de progresso/))
  test('arquivo de uma versão mais nova do app pede para atualizar', () => {
    const futuro = exportar([]).replace(`"schemaVersion":${VERSAO_DO_ESQUEMA}`, '"schemaVersion":99')
    expect(() => importar(futuro)).toThrow(/versão mais nova/)
  })
})

describe('juntar', () => {
  test('sessões diferentes se somam, em ordem de data', () => {
    const antiga = { ...sessao('velha', 'AA'), inicio: 0 }
    expect(juntar([sessao('a', 'KK')], [antiga]).map((s) => s.id)).toEqual(['velha', 'a'])
  })
  test('importar o mesmo arquivo duas vezes não duplica', () =>
    expect(juntar([sessao('a', 'KK')], [sessao('a', 'KK')])).toHaveLength(1))
  test('mesma sessão com mais mãos de um lado: fica a mais completa', () => {
    expect(juntar([sessao('a', 'KK')], [sessao('a', 'KK', 'JJ')])[0]!.decisoes).toHaveLength(2)
    expect(juntar([sessao('a', 'KK', 'JJ')], [sessao('a', 'KK')])[0]!.decisoes).toHaveLength(2)
  })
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
    const [s] = importar(antigo)
    expect(s!.decisoes.map((d) => d.gravidade)).toEqual(['marginal', 'grosseiro', undefined])
  })
  test('backup da versão 2 importa sem perder mãos, e as sessões antigas entram como desafio', () => {
    const antiga = (id: string, ...maos: string[]) => ({ id, inicio: 1, decisoes: maos.map((m) => decisao(m)) })
    const v2 = JSON.stringify({ schemaVersion: 2, sessoes: [antiga('a', 'KK', 'JJ'), antiga('b', 'A5s')] })
    const sessoes = importar(v2)
    expect(sessoes.map((s) => s.modo)).toEqual(['desafio', 'desafio'])
    expect(sessoes.map((s) => s.decisoes)).toEqual([[decisao('KK'), decisao('JJ')], [decisao('A5s')]])
  })
  test('backup da versão 1 passa por todas as migrações sem perder mãos', () => {
    const v1 = { ...decisao('KK'), gravidade: 'grave' }
    const [s] = importar(JSON.stringify({ schemaVersion: 1, sessoes: [{ id: 'a', inicio: 1, decisoes: [v1, v1] }] }))
    expect(s).toMatchObject({ modo: 'desafio' })
    expect(s!.decisoes.map((d) => [d.mao, d.gravidade])).toEqual([['KK', 'grosseiro'], ['KK', 'grosseiro']])
  })
  test('progresso já salvo no aparelho na versão 2 continua lá ao abrir o app novo', () => {
    const d = deposito({
      [CHAVE]: JSON.stringify({ schemaVersion: 2, sessoes: [{ id: 'a', inicio: 1, decisoes: [decisao('KK')] }] }),
    })
    expect(carregar(d)).toEqual({ sessoes: [{ ...sessao('a', 'KK'), modo: 'desafio', total: 30, n: 2 }] })
  })
  test('backup da versão 3: o desafio ganha 30 mãos e Hard, que era o único tamanho e a única dificuldade; o estudo não muda', () => {
    const v3 = JSON.stringify({ schemaVersion: 3, sessoes: [sessao('e', 'KK'), { ...sessao('d', 'JJ'), modo: 'desafio' }] })
    expect(importar(v3)).toEqual([sessao('e', 'KK'), { ...sessao('d', 'JJ'), modo: 'desafio', total: 30, n: 2 }])
  })
})

describe('modo da sessão', () => {
  test('estudo e desafio voltam cada um com o seu modo', () => {
    const sessoes = [sessao('a', 'KK'), { ...sessao('b', 'JJ'), modo: 'desafio' as const }]
    expect(importar(exportar(sessoes)).map((s) => s.modo)).toEqual(['estudo', 'desafio'])
  })
  test('arquivo da versão atual sem o modo é recusado', () => {
    const semModo = exportar([sessao('a', 'KK')]).replace('"modo":"estudo",', '')
    expect(() => importar(semModo)).toThrow(/não é um arquivo de progresso/)
  })
})

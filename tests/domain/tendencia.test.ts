import { describe, expect, test } from 'vitest'
import { decidir, type Decisao } from '../../src/domain/pontuacao.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import type { IdAcao } from '../../src/domain/spot.ts'
import { tendencia } from '../../src/domain/tendencia.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

const jogar = (spot: SpotDeTreino, ...maos: [string, IdAcao][]): Decisao[] =>
  maos.map(([mao, acao], i) => decidir(spot, mao, acao, { ms: 1000, em: i, limiteLento: 5 }))

/** n mãos iguais, para montar amostras. */
const vezes = (n: number, mao: string, acao: IdAcao): [string, IdAcao][] => Array(n).fill([mao, acao])

describe('tendência em taxa, cada lado dividido pelas mãos daquele lado', () => {
  test('open do BTN: 1 fold errado em 4 mãos de open = 25% tight; 1 open errado em 8 mãos de fold = 12.5% loose', () => {
    const t = tendencia(btn, jogar(btn, ...vezes(3, 'AA', 'raise'), ['KK', 'fold'], ...vezes(7, '72o', 'fold'), ['83o', 'raise']))
    expect(t.tight).toEqual({ erros: 1, maos: 4, parcela: 0.25 })
    expect(t.loose).toEqual({ erros: 1, maos: 8, parcela: 0.125 })
    expect(t.lado).toBe('tight')
  })
  test('mais erros loose em número não quer dizer loose: 2 de 40 mãos de fold (5%) contra 1 de 5 de open (20%) é tight', () => {
    const t = tendencia(
      btn,
      jogar(btn, ...vezes(38, '72o', 'fold'), ...vezes(2, '83o', 'raise'), ...vezes(4, 'AA', 'raise'), ['KK', 'fold']),
    )
    expect([t.loose.erros, t.tight.erros]).toEqual([2, 1])
    expect(t.lado).toBe('tight')
  })
  test('sem erros é equilibrado; sem mãos, não há tendência', () => {
    expect(tendencia(btn, jogar(btn, ['AA', 'raise'], ['72o', 'fold'])).lado).toBe('equilibrado')
    expect(tendencia(btn, []).lado).toBeNull()
  })
  test('passive e aggressive só aparecem em spot com call e raise', () => {
    expect(tendencia(btn, jogar(btn, ['AA', 'raise'])).passive).toBeUndefined()
    const t = tendencia(bb, jogar(bb, ['AA', 'call'], ['KK', 'raise'], ['JJ', 'raise'], ['TT', 'call']))
    expect(t.passive).toEqual({ erros: 1, maos: 2, parcela: 0.5 })
    expect(t.aggressive).toEqual({ erros: 1, maos: 2, parcela: 0.5 })
  })
  test('pagar com mão de 3bet não é tight nem loose: só passive', () => {
    const t = tendencia(bb, jogar(bb, ['AA', 'call']))
    expect([t.tight.erros, t.loose.erros, t.passive!.erros]).toEqual([0, 0, 1])
  })
})

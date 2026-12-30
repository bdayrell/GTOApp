import type { Mao } from '../../src/domain/maos.ts'
import { decidir, type Decisao } from '../../src/domain/pontuacao.ts'
import type { ModoDaSessao, SessaoSalva } from '../../src/domain/progresso.ts'
import { prepararSpot, type SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import { montarSpot, type IdAcao } from '../../src/domain/spot.ts'

const simplify = { minFreq: 0.15, maxFreq: 0.85 }

/** Defesa do BB contra open do UTG, com o range que o teste escrever (nada listado = fold). */
export function bbVsUtg(range: { raise?: string; call?: string }, id = 'bb-vs-utg', version = 1): SpotDeTreino {
  const spot = montarSpot(`${id}.yaml`, {
    id,
    name: 'BB vs UTG',
    format: 'cash-6max',
    stackBB: 100,
    ante: 0,
    hero: 'BB',
    history: [{ pos: 'UTG', action: 'raise', sizeBB: 2.5 }],
    actions: [{ id: 'fold' }, { id: 'call' }, { id: 'raise', sizeBB: 11, label: '3bet 11bb' }],
    default: 'fold',
    range,
    source: 'teste',
    version,
  })
  return prepararSpot(spot, { simplify })
}

/** Open do BTN, só fold ou raise. */
export function btnOpen(raise: string, id = 'btn-open'): SpotDeTreino {
  const spot = montarSpot(`${id}.yaml`, {
    id,
    name: 'Open do BTN',
    format: 'cash-6max',
    stackBB: 100,
    ante: 0,
    hero: 'BTN',
    history: [],
    actions: [{ id: 'fold' }, { id: 'raise', sizeBB: 2.5, label: 'Open 2.5bb' }],
    default: 'fold',
    range: { raise },
    source: 'teste',
    version: 1,
  })
  return prepararSpot(spot, { simplify })
}

/** Decisões num spot, na ordem escrita: [mão, ação]. */
export const jogar = (spot: SpotDeTreino, ...maos: [Mao, IdAcao][]): Decisao[] =>
  maos.map(([mao, acao], i) => decidir(spot, mao, acao, { ms: 1000, em: i, limiteLento: 5 }))

const DIA_MS = 86_400_000
/** As mesmas decisões, jogadas no dia `dia`. */
export const noDia = (dia: number, decisoes: Decisao[]): Decisao[] => decisoes.map((d, i) => ({ ...d, em: dia * DIA_MS + 43_200_000 + i }))
/** Estudo com o range à vista em todas as mãos. */
export const comRange = (decisoes: Decisao[]): Decisao[] => decisoes.map((d) => ({ ...d, rangeAberto: true }))

/** A mesma mão jogada n vezes, para montar amostras. */
export const vezes = (n: number, mao: Mao, acao: IdAcao): [Mao, IdAcao][] =>
  Array.from({ length: n }, () => [mao, acao])

export const sessaoDe = (modo: ModoDaSessao, id: string, inicio: number, ...decisoes: Decisao[][]): SessaoSalva => ({
  id,
  inicio,
  modo,
  decisoes: decisoes.flat(),
})

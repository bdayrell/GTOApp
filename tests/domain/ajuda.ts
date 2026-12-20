import { prepararSpot, type SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import { montarSpot } from '../../src/domain/spot.ts'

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

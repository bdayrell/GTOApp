import { expect, test } from 'vitest'
import { apelidosDosSpots } from '../../src/domain/apelidos.ts'

const bbVs = (pos: 'UTG' | 'BTN') => ({ id: `bb-${pos}`, hero: 'BB' as const, history: [{ pos, action: 'raise' as const, sizeBB: 2.5 }] })
const sb = { id: 'sb', hero: 'SB' as const, history: [] }

test('uma posição só: BB e SB bastam', () =>
  expect([...apelidosDosSpots([bbVs('UTG'), sb]).values()]).toEqual(['BB', 'SB']))
test('dois spots no BB: o apelido diz contra quem', () =>
  expect([...apelidosDosSpots([bbVs('UTG'), bbVs('BTN'), sb]).values()]).toEqual(['BB vs UTG', 'BB vs BTN', 'SB']))
test('SB abrindo e SB contra open: "SB open" e "SB vs UTG"', () =>
  expect([...apelidosDosSpots([sb, { ...bbVs('UTG'), id: 'x', hero: 'SB' }]).values()]).toEqual(['SB open', 'SB vs UTG']))

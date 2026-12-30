import { describe, expect, test } from 'vitest'
import { lerOrdem, naOrdem } from '../../src/domain/ordem.ts'

const spots = ['bb-vs-btn', 'btn', 'novo', 'utg'].map((id) => ({ id }))
const ids = (l: { id: string }[]) => l.map((s) => s.id)

describe('uma ordem só de spots, em todas as telas', () => {
  test('open do BTN, open do UTG e BB vs BTN: aparecem nesta ordem, e não na alfabética', () =>
    expect(ids(naOrdem(spots, ['btn', 'utg', 'bb-vs-btn']))).toEqual(['btn', 'utg', 'bb-vs-btn', 'novo']))
  test('spot novo, que ainda não está na ordem, vai para o fim em vez de sumir', () =>
    expect(ids(naOrdem(spots, ['utg']))).toEqual(['utg', 'bb-vs-btn', 'btn', 'novo']))
  test('spot da ordem que não existe no app é ignorado', () =>
    expect(ids(naOrdem([{ id: 'btn' }], ['sumiu', 'btn']))).toEqual(['btn']))
  test('o mesmo spot duas vezes na ordem é recusado', () => expect(() => lerOrdem({ ordem: ['btn', 'btn'] })).toThrow(/btn aparece duas vezes/))
  test('arquivo sem a ordem é recusado', () => expect(() => lerOrdem({})).toThrow(/jornada\.yaml/))
})

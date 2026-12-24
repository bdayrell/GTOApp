import { describe, expect, test } from 'vitest'
import { acaoAnterior, lugaresDaMesa, poteBB } from '../../src/domain/mesa.ts'
import type { Spot } from '../../src/domain/spot.ts'

type Contexto = Pick<Spot, 'hero' | 'history'>
const bbVsUtg: Contexto = { hero: 'BB', history: [{ pos: 'UTG', action: 'raise', sizeBB: 2.5 }] }
const sbOpen: Contexto = { hero: 'SB', history: [] }
const btnVs3bet: Contexto = {
  hero: 'BTN',
  history: [
    { pos: 'BTN', action: 'raise', sizeBB: 2.5 },
    { pos: 'BB', action: 'raise', sizeBB: 11 },
  ],
}
const resumo = (c: Contexto) => Object.fromEntries(lugaresDaMesa(c).map((l) => [l.pos, `${l.situacao} ${l.apostaBB}`]))

describe('lugares da mesa', () => {
  test('BB vs open do UTG: UTG apostou 2.5bb, HJ, CO, BTN e SB foldaram', () =>
    expect(resumo(bbVsUtg)).toEqual({
      BB: 'heroi 1', UTG: 'raise 2.5', HJ: 'foldou 0', CO: 'foldou 0', BTN: 'foldou 0', SB: 'foldou 0.5',
    }))
  test('open do SB: todos foldaram até o SB e o BB ainda vai agir', () =>
    expect(resumo(sbOpen)).toEqual({
      SB: 'heroi 0.5', BB: 'aguarda 1', UTG: 'foldou 0', HJ: 'foldou 0', CO: 'foldou 0', BTN: 'foldou 0',
    }))
  test('BTN que abriu e tomou 3bet do BB: o SB já foldou', () =>
    expect(resumo(btnVs3bet)).toMatchObject({ BTN: 'heroi 2.5', SB: 'foldou 0.5', BB: 'raise 11' }))
  test('squeeze: quem pagou aparece com o valor do open', () =>
    expect(
      resumo({ hero: 'BB', history: [...bbVsUtg.history, { pos: 'CO', action: 'call' }] }),
    ).toMatchObject({ CO: 'call 2.5', HJ: 'foldou 0' }))
  test('a lista começa no herói e segue a ordem de ação', () =>
    expect(lugaresDaMesa(bbVsUtg).map((l) => l.pos)).toEqual(['BB', 'UTG', 'HJ', 'CO', 'BTN', 'SB']))
})

describe('pote antes da sua ação', () => {
  test('BB vs open de 2.5bb do UTG: 2.5 + 0.5 + 1 = 4bb', () => expect(poteBB(bbVsUtg)).toBe(4))
  test('todos foldaram até o SB: só as blinds, 1.5bb', () => expect(poteBB(sbOpen)).toBe(1.5))
  test('BTN abriu 2.5bb e o BB deu 3bet para 11bb: 14bb', () => expect(poteBB(btnVs3bet)).toBe(14))
})

describe('ação anterior em frase', () => {
  test('open com tamanho', () => expect(acaoAnterior(bbVsUtg)).toBe('UTG deu open de 2.5bb'))
  test('sem ação antes', () => expect(acaoAnterior(sbOpen)).toBe('Todos foldaram até você'))
  test('UTG é o primeiro a agir', () => expect(acaoAnterior({ hero: 'UTG', history: [] })).toBe('Você é o primeiro a agir'))
  test('open do próprio herói e 3bet', () =>
    expect(acaoAnterior(btnVs3bet)).toBe('Você deu open de 2.5bb, BB deu 3bet para 11bb'))
})

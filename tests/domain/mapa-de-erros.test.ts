import { describe, expect, test } from 'vitest'
import { caminhoAteATroca, ligacoes, mapaDeErros } from '../../src/domain/mapa-de-erros.ts'
import { progressoDoSpot } from '../../src/domain/progresso.ts'
import type { Decisao } from '../../src/domain/pontuacao.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22, A9s-A2s' })
const mapa = (d: Decisao[]) => mapaDeErros(progressoDoSpot([sessaoDe('desafio', 'a', 1, d)], bb).porMao)

describe('mapa de erros: só o que você errou ganha cor', () => {
  test('foldou 88 uma vez: 88 pinta de tight, e 99 e 77 ficam sem cor', () => {
    const m = mapa(jogar(bb, ['88', 'fold']))
    expect(m['88']).toEqual({ direcao: 'tight', forca: 1 / 2.5 })
    expect([m['99'], m['77']]).toEqual([{ forca: 0 }, { forca: 0 }])
  })
  test('acertos na mesma mão enfraquecem a cor: 1 erro em 4 é mais fraco que 1 em 1', () =>
    expect(mapa(jogar(bb, ['88', 'fold'], ...vezes(3, '88', 'call')))['88']!.forca).toBeCloseTo(1 / 5.5))
  test('a cor é o lado mais comum: 2 folds e 1 3bet com JJ é tight', () =>
    expect(mapa(jogar(bb, ['JJ', 'raise'], ['JJ', 'fold'], ['JJ', 'fold']))['JJ']!.direcao).toBe('tight'))
  test('nenhum erro: as 169 mãos sem cor', () => {
    const m = mapa(jogar(bb, ['88', 'call']))
    expect(Object.values(m)).toHaveLength(169)
    expect(Object.values(m).every((c) => c.forca === 0 && c.direcao === undefined)).toBe(true)
  })
})

describe('erros vizinhos para o mesmo lado são um problema só', () => {
  test('foldou 99, 88 e 66: 99 e 88 se ligam, 66 fica sozinha', () =>
    expect(ligacoes(mapa(jogar(bb, ['99', 'fold'], ['88', 'fold'], ['66', 'fold'])))).toEqual([['99', '88']]))
  test('foldou JJ e pagou com QQ: lados diferentes não se ligam', () =>
    expect(ligacoes(mapa(jogar(bb, ['JJ', 'fold'], ['QQ', 'call'])))).toEqual([]))
  test('A5s e A5o não são vizinhas, mesmo para o mesmo lado', () =>
    expect(ligacoes(mapa(jogar(bb, ['A5s', 'fold'], ['22', 'fold'])))).toEqual([]))
})

describe('o caminho da mão até onde o range muda', () => {
  const btn = btnOpen('22+, A2s+, K5s+, Q8s+, J7s+, T7s+, 97s+, 86s+, 75s+')
  test('T6s é fold: a diagonal acende até J7s, que abre; para baixo nada muda', () =>
    expect(caminhoAteATroca(btn, 'T6s')).toEqual(['J7s', 'T6s']))
  test('97s abre: a diagonal desce até 64s, que é fold, e não sobe, porque tudo acima abre', () =>
    expect(caminhoAteATroca(btn, '97s')).toEqual(['97s', '86s', '75s', '64s']))
  test('K7s anda no kicker, até K4s', () => expect(caminhoAteATroca(btn, 'K7s')).toEqual(['K7s', 'K6s', 'K5s', 'K4s']))
  test('pares andam nos pares: 88 paga, e QQ já é 3bet', () => expect(caminhoAteATroca(bb, '88')).toEqual(['QQ', 'JJ', 'TT', '99', '88']))
  test('offsuit anda na sua diagonal, sem passar para os pares', () => expect(caminhoAteATroca(btn, 'T9o')).toEqual(['T9o']))
})

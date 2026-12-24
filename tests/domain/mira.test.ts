import { describe, expect, test } from 'vitest'
import { leituraDaMira, ladoDaMira, mira, travarNaMira } from '../../src/domain/mira.ts'
import { bbVsUtg, btnOpen, jogar, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')

describe('mira: o centro é o range', () => {
  test('sem erros fica no centro, sem mancha', () => {
    const m = mira(bb, jogar(bb, ['AA', 'raise'], ['JJ', 'call'], ['72o', 'fold']))!
    expect(m).toMatchObject({ x: 0, y: 0, erro: 0 })
  })
  test('foldou 3 de 10 mãos de jogo e jogou 1 de 10 de fold: 20 pontos para tight', () => {
    const m = mira(btn, jogar(btn, ...vezes(7, 'AA', 'raise'), ...vezes(3, '22', 'fold'), ...vezes(9, '72o', 'fold'), ['83o', 'raise']))!
    expect(m.x).toBeCloseTo(-0.2)
    expect(m.erro).toBeCloseTo(0.2)
    expect(m.veredito).toBe('tight')
  })
  test('pagou metade das mãos de 3bet: 50 pontos para passive, e nada para tight ou loose', () => {
    const m = mira(bb, jogar(bb, ['AA', 'call'], ['KK', 'raise'], ['JJ', 'call'], ['72o', 'fold']))!
    expect(m).toMatchObject({ x: 0, y: -0.5 })
  })
  test('deu 3bet com metade das mãos de call: para cima, aggressive', () =>
    expect(mira(bb, jogar(bb, ['JJ', 'raise'], ['TT', 'call'], ['AA', 'raise']))!.y).toBe(0.5))
  test('erra muito para os dois lados: fica no centro, mas com mancha grande', () => {
    const m = mira(btn, jogar(btn, ...vezes(5, 'AA', 'raise'), ...vezes(5, 'KK', 'fold'), ...vezes(5, '72o', 'fold'), ...vezes(5, '83o', 'raise')))!
    expect(m).toMatchObject({ x: 0, erro: 0.5, veredito: 'equilibrado' })
  })
  test('open do BTN não tem call: a mira é uma linha, na altura do meio', () => {
    expect(mira(btn, jogar(btn, ['AA', 'fold']))).toMatchObject({ soHorizontal: true, y: 0 })
    expect(mira(bb, jogar(bb, ['AA', 'fold']))!.soHorizontal).toBe(false)
  })
  test('7 mãos de jogo é pouco: sem veredito, mas com o "x de y"; com 8 já tem', () => {
    const com = (n: number) => mira(btn, jogar(btn, ...vezes(n, 'AA', 'fold'), ...vezes(8, '72o', 'fold')))!
    expect(com(7).veredito).toBeNull()
    expect(com(7).tendencia.tight).toMatchObject({ erros: 7, maos: 7 })
    expect(com(8).veredito).toBe('tight')
  })
  test('sem mãos não há mira', () => expect(mira(btn, [])).toBeNull())
  test('o desenho trava em 36 pontos', () =>
    expect([-0.9, -0.36, 0.1, 0.5].map(travarNaMira)).toEqual([-0.36, -0.36, 0.1, 0.36]))
})

describe('a mira em uma frase', () => {
  const btnCom = (tight: number, loose: number) =>
    mira(btn, jogar(btn, ...vezes(20 - tight, 'AA', 'raise'), ...vezes(tight, 'KK', 'fold'), ...vezes(20 - loose, '72o', 'fold'), ...vezes(loose, '83o', 'raise')))!
  test('o lado que mais pesa vira a frase', () => {
    expect(leituraDaMira(btnCom(5, 1))).toBe('Você folda mais do que o range pede.')
    expect(leituraDaMira(btnCom(1, 5))).toBe('Você joga mãos que o range folda.')
  })
  test('no BB: pagar com mão de 3bet e dar 3bet com mão de call', () => {
    const bbCom = (aa: 'call' | 'raise', jj: 'call' | 'raise') =>
      mira(bb, jogar(bb, ...vezes(8, '72o', 'fold'), ...vezes(4, 'AA', aa), ...vezes(4, 'JJ', jj)))!
    expect(leituraDaMira(bbCom('call', 'call'))).toBe('Você paga onde o range aumenta.')
    expect(leituraDaMira(bbCom('raise', 'raise'))).toBe('Você aumenta onde o range só paga.')
  })
  test('errar muito para os dois lados não é estar perto do range', () =>
    expect(leituraDaMira(btnCom(6, 6))).toBe('Você erra para os dois lados.'))
  test('quase sem erro: perto do range', () => expect(leituraDaMira(btnCom(1, 1))).toBe('Você está perto do range.'))
  test('com menos de 8 mãos de um lado, não opina', () =>
    expect(leituraDaMira(mira(btn, jogar(btn, ...vezes(7, 'AA', 'fold'), ...vezes(20, '72o', 'fold')))!)).toBe(
      'Ainda são poucas mãos para dizer para que lado você erra.',
    ))
})

describe('a mira em uma palavra, para a página de todos os spots', () => {
  test('folda demais é tight; paga mão de 3bet é passive', () => {
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(8, 'AA', 'fold'), ...vezes(8, '72o', 'fold')))!)).toBe('tight')
    expect(ladoDaMira(mira(bb, jogar(bb, ...vezes(8, 'AA', 'call'), ...vezes(8, '72o', 'fold')))!)).toBe('passive')
  })
  test('sem erro está perto do range; errando metade para cada lado, não', () => {
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(8, 'AA', 'raise'), ...vezes(8, '72o', 'fold')))!)).toBe('perto do range')
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(8, 'AA', 'fold'), ...vezes(8, '72o', 'raise')))!)).toBe('os dois lados')
  })
  test('com 7 mãos de jogo, poucas mãos', () =>
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(7, 'AA', 'fold'), ...vezes(8, '72o', 'fold')))!)).toBe('poucas mãos'))
})

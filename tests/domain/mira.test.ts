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
  test('pagou 4 de 8 mãos de 3bet: desce para passive, puxado para o centro (4 em 16), e nada para tight ou loose', () => {
    const m = mira(bb, jogar(bb, ...vezes(4, 'AA', 'call'), ...vezes(4, 'KK', 'raise'), ...vezes(8, 'JJ', 'call'), ['72o', 'fold']))!
    expect(m).toMatchObject({ x: 0, y: -0.25 })
  })
  test('deu 3bet com 4 de 8 mãos de call: sobe para aggressive', () =>
    expect(mira(bb, jogar(bb, ...vezes(4, 'JJ', 'raise'), ...vezes(4, 'TT', 'call'), ...vezes(8, 'AA', 'raise')))!.y).toBe(0.25))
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
      mira(bb, jogar(bb, ...vezes(8, '72o', 'fold'), ...vezes(8, 'AA', aa), ...vezes(8, 'JJ', jj)))!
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
    expect(ladoDaMira(mira(bb, jogar(bb, ...vezes(8, 'AA', 'call'), ...vezes(8, 'JJ', 'call'), ...vezes(8, '72o', 'fold')))!)).toBe('passive')
  })
  test('sem erro está perto do range; errando metade para cada lado, não', () => {
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(8, 'AA', 'raise'), ...vezes(8, '72o', 'fold')))!)).toBe('perto do range')
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(8, 'AA', 'fold'), ...vezes(8, '72o', 'raise')))!)).toBe('os dois lados')
  })
  test('com 7 mãos de jogo, poucas mãos', () =>
    expect(ladoDaMira(mira(btn, jogar(btn, ...vezes(7, 'AA', 'fold'), ...vezes(8, '72o', 'fold')))!)).toBe('poucas mãos'))
})

describe('passive e aggressive: um desafio tem só 7 ou 8 mãos de 3bet', () => {
  /** 15 folds certos, `raise` mãos de 3bet (as `pagas` primeiras com call) e `call` mãos de call. */
  const bbCom = (raise: number, pagas: number, call: number) =>
    mira(bb, jogar(bb, ...vezes(15, '72o', 'fold'), ...vezes(pagas, 'AA', 'call'), ...vezes(raise - pagas, 'AA', 'raise'), ...vezes(call, 'JJ', 'call')))!
  test('pagou 1 de 7: o ponto mal sai do centro, e ninguém diz que você é passive', () => {
    const m = bbCom(7, 1, 8)
    expect(m.y).toBeCloseTo(-1 / 15)
    expect(ladoDaMira(m)).toBe('perto do range')
  })
  test('pagou 2 de 7: ainda pode ser acaso; pagou 3 de 7: passive', () => {
    expect(ladoDaMira(bbCom(7, 2, 8))).not.toBe('passive')
    expect(ladoDaMira(bbCom(7, 3, 8))).toBe('passive')
  })
  test('pagou 7 de 7: passive, bem para baixo', () => {
    expect(bbCom(7, 7, 8).y).toBeCloseTo(-7 / 15)
    expect(leituraDaMira(bbCom(7, 7, 8))).toBe('Você paga onde o range aumenta.')
  })
  test('com 4 mãos de 3bet não opina: fica na altura do centro', () => {
    const m = bbCom(4, 4, 8)
    expect(m).toMatchObject({ y: 0, faltaVertical: true })
    expect(m.tendencia.passive).toMatchObject({ erros: 4, maos: 4 })
    expect(leituraDaMira(m)).toBe('Você não está tight nem loose.')
    expect(bbCom(5, 4, 8).faltaVertical).toBe(false)
  })
  test('sem nenhum erro, continua "perto do range"', () => expect(leituraDaMira(bbCom(7, 0, 8))).toBe('Você está perto do range.'))
  test('tight e loose seguem com a regra de antes: 8 de jogo e 8 de fold', () => {
    const m = mira(bb, jogar(bb, ...vezes(8, '72o', 'fold'), ...vezes(4, 'AA', 'fold'), ...vezes(4, 'JJ', 'call')))!
    expect(leituraDaMira(m)).toBe('Você folda mais do que o range pede.')
  })
  test('open do BTN não tem call: não falta nada', () =>
    expect(mira(btn, jogar(btn, ['AA', 'raise']))!.faltaVertical).toBe(false))
})

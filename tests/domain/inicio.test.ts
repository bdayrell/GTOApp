import { describe, expect, test } from 'vitest'
import { treinosRecentes, maosDaSemana, resumoDosTreinos, saudacao } from '../../src/domain/inicio.ts'
import { bbVsUtg, btnOpen, comRange, jogar, sessaoDe, vezes } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+', call: 'JJ-22' })
const btn = btnOpen('22+')
const agora = new Date(2026, 11, 24, 10).getTime()
const em = (dia: number, hora = 12) => new Date(2026, 11, dia, hora).getTime()

describe('frase do spot no início', () => {
  test('nunca treinou aqui sem o range: diz isso, mesmo que já tenha estudado com ele', () => {
    const estudo = sessaoDe('estudo', 'e', em(23), comRange(jogar(bb, ['AA', 'raise'])))
    expect(resumoDosTreinos([], [bb], agora)).toBe('Você ainda não treinou aqui.')
    expect(resumoDosTreinos([estudo], [bb], agora)).toBe('Você ainda não treinou aqui.')
  })
  test('um spot: acerto e para que lado erra', () => {
    const d = sessaoDe('desafio', 'd', em(23), jogar(btn, ...vezes(5, 'AA', 'raise'), ...vezes(5, 'KK', 'fold'), ...vezes(10, '72o', 'fold')))
    expect(resumoDosTreinos([d], [btn], agora)).toBe('75% de acerto no Hard. Você folda mais do que o range pede.')
  })
  test('treino de outro spot não conta neste', () => {
    const d = sessaoDe('desafio', 'd', em(23), jogar(btn, ['AA', 'raise']))
    expect(resumoDosTreinos([d], [bb], agora)).toBe('Você ainda não treinou aqui.')
  })
  test('vários spots: acerto somado e quando foi o último', () => {
    const d = (dia: number, hora?: number) => {
      const s = sessaoDe('desafio', `d${dia}`, em(dia, hora), jogar(btn, ['AA', 'raise']), jogar(bb, ['AA', 'fold']))
      return { ...s, decisoes: s.decisoes.map((x) => ({ ...x, em: s.inicio })) }
    }
    const frase = (dia: number, hora?: number) => resumoDosTreinos([d(dia, hora)], [bb, btn], agora)
    expect(frase(24, 1)).toBe('50% de acerto no Hard. Último treino hoje.')
    expect(frase(23, 23)).toBe('50% de acerto no Hard. Último treino ontem.')
    expect(frase(20)).toBe('50% de acerto no Hard. Último treino há 4 dias.')
  })
  test('passou do Easy para o Insane: a frase fala só do Insane', () => {
    const d = (id: string, dia: number, n: number, acao: 'raise' | 'fold') => ({ ...sessaoDe('desafio', id, em(dia), jogar(btn, ...vezes(10, 'AA', acao), ...vezes(10, '72o', 'fold'))), n })
    expect(resumoDosTreinos([d('i', 23, 1, 'fold'), d('e', 20, 0, 'raise')], [btn], agora)).toMatch(/^50% de acerto no Insane\./)
  })
  test('só treinos com mais de 30 dias: não diz que nunca fez', () => {
    const velho = sessaoDe('desafio', 'v', em(24) - 40 * 86_400_000, jogar(btn, ['AA', 'raise']))
    expect(resumoDosTreinos([velho], [btn], agora)).toBe('Nenhum treino nos últimos 30 dias.')
  })
})

describe('treinos de um spot em 30 dias', () => {
  const d = (id: string, dia: number, ...maos: Parameters<typeof jogar>[1][]) => sessaoDe('desafio', id, em(dia), jogar(btn, ...maos))
  test('dois treinos, 3 certas em 4: 75%', () =>
    expect(treinosRecentes([d('a', 20, ['AA', 'raise'], ['KK', 'fold']), d('b', 23, ...vezes(2, 'AA', 'raise'))], btn, agora)).toEqual({
      treinos: 2,
      acerto: 0.75,
    }))
  test('sem treino aqui não há número: estudo com o range aberto, outro spot e mais de 30 dias não contam', () => {
    const estudo = sessaoDe('estudo', 'e', em(23), comRange(jogar(bb, ['AA', 'raise'])))
    const velho = sessaoDe('desafio', 'v', em(24) - 40 * 86_400_000, jogar(bb, ['AA', 'raise']))
    expect(treinosRecentes([estudo, velho, d('a', 23, ['AA', 'raise'])], bb, agora)).toBeNull()
  })
})

describe('mãos da semana', () => {
  test('conta estudo e desafio, dia a dia, terminando hoje', () => {
    const s = maosDaSemana(
      [
        { ...sessaoDe('estudo', 'a', em(24, 1)), decisoes: jogar(bb, ...vezes(3, 'AA', 'raise')).map((d) => ({ ...d, em: em(24, 1) })) },
        { ...sessaoDe('desafio', 'b', em(18)), decisoes: jogar(bb, ...vezes(2, 'AA', 'raise')).map((d) => ({ ...d, em: em(18) })) },
        { ...sessaoDe('desafio', 'c', em(17)), decisoes: jogar(bb, ['AA', 'raise']).map((d) => ({ ...d, em: em(17, 23) })) },
      ],
      agora,
    )
    expect(s.dias.map((d) => d.maos)).toEqual([2, 0, 0, 0, 0, 0, 3])
    // 24/12/2026 é quinta-feira.
    expect(s.dias.map((d) => d.letra).join('')).toBe('SSDSTQQ')
    expect(s).toMatchObject({ maos: 5, diasJogados: 2 })
  })
})

describe('saudação', () => {
  test('muda com a hora e só usa o nome se houver', () => {
    expect(saudacao(8, 'Ana')).toBe('Bom dia, Ana')
    expect(saudacao(12, '')).toBe('Boa tarde')
    expect(saudacao(18, '  ')).toBe('Boa noite')
    expect(saudacao(3, 'Ana')).toBe('Boa noite, Ana')
  })
})

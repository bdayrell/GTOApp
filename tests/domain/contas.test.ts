import { describe, expect, test } from 'vitest'
import { diferencaDaMedia, queContam, queMedem, spotsNaEvolucao, ultimaEMedia, ultimosSpots } from '../../src/domain/contas.ts'
import { btnOpen, comRange, jogar, noDia, sessaoDe, vezes } from './ajuda.ts'

const btn = btnOpen('22+')
const maos = (n: number) => jogar(btn, ...vezes(n, 'AA', 'raise'))
const ids = (l: { id: string }[]) => l.map((s) => s.id)

describe('o que conta', () => {
  test('estudo sem abrir o range conta igual a um desafio', () => {
    const l = [sessaoDe('estudo', 'e', 1, maos(3)), sessaoDe('desafio', 'd', 2, maos(3))]
    expect(ids(queContam(l))).toEqual(['e', 'd'])
  })
  test('abriu o range em 2 de 5 mãos: só as outras 3 contam', () =>
    expect(queContam([sessaoDe('estudo', 'e', 1, comRange(maos(2)), maos(3))])[0]!.decisoes).toHaveLength(3))
  test('estudo antigo, de quando o app não guardava se o range estava aberto, fica de fora; desafio antigo conta', () => {
    const antigas = maos(3).map(({ rangeAberto: _, ...d }) => d)
    expect(ids(queContam([sessaoDe('estudo', 'e', 1, antigas), sessaoDe('desafio', 'd', 2, antigas)]))).toEqual(['d'])
  })
  test('reforço conta para os leaks e o mapa, mas não para o acerto: ele só traz as mãos em que você erra', () => {
    const l = [{ ...sessaoDe('estudo', 'r', 1, maos(3)), tipo: 'reforco' as const }, sessaoDe('estudo', 'e', 2, maos(3))]
    expect([ids(queContam(l)), ids(queMedem(l))]).toEqual([['r', 'e'], ['e']])
  })
})

describe('a última contra a sua média', () => {
  const d = (id: string, inicio: number, n: number, certas: number, erradas = 0) => ({
    ...sessaoDe('desafio', id, inicio, jogar(btn, ...vezes(certas, 'AA', 'raise'), ...vezes(erradas, 'AA', 'fold'))),
    n,
  })
  const diferenca = (...l: ReturnType<typeof d>[]) => diferencaDaMedia(ultimaEMedia(l)!)

  test('três treinos: a última é só o mais novo, e a média são os outros dois, mesmo fora de ordem', () => {
    const c = ultimaEMedia([d('c', 3, 2, 30), d('a', 1, 2, 25), d('b', 2, 2, 20)])!
    expect([c.ultima.length, c.media.length]).toEqual([30, 45])
  })
  test('num treino misturado o spot teve só 5 mãos: a última junta os mais recentes até somar 20', () => {
    const c = ultimaEMedia([d('a', 1, 2, 30), d('b', 2, 2, 16), d('c', 3, 2, 5)])!
    expect([c.ultima.length, c.media.length]).toEqual([21, 30])
  })
  test('passou do Hard para o Insane: o Hard não vira média', () =>
    expect(ultimaEMedia([d('a', 1, 2, 30), d('b', 2, 1, 30)])).toMatchObject({ n: 1, media: [] }))
  test('90% contra 80%: 10 pontos ainda é "na sua média"', () => expect(diferenca(d('a', 1, 2, 24, 6), d('b', 2, 2, 27, 3))).toBe(0))
  test('93% contra 80%: 13 pontos acima; 63% contra 80%: 17 abaixo', () => {
    expect(diferenca(d('a', 1, 2, 24, 6), d('b', 2, 2, 28, 2))).toBe(13)
    expect(diferenca(d('a', 1, 2, 24, 6), d('b', 2, 2, 19, 11))).toBe(-17)
  })
  test('com 10 mãos de média ainda não compara; sem mãos, não há nada', () => {
    expect(diferenca(d('a', 1, 2, 10), d('b', 2, 2, 30))).toBeNull()
    expect(ultimaEMedia([])).toBeNull()
  })
})

test('os últimos spots treinados, do mais recente para trás; reforço não conta como treino', () => {
  const spots = ['a', 'b', 'c', 'd'].map((id) => btnOpen('22+', id))
  const sessoes = spots.map((s, i) => sessaoDe('desafio', s.id, i, noDia(i + 1, jogar(s, ['AA', 'raise']))))
  sessoes.push({ ...sessaoDe('estudo', 'r', 9, noDia(9, jogar(spots[0]!, ['AA', 'raise']))), tipo: 'reforco' })
  expect(ultimosSpots(sessoes, spots, 3).map((s) => s.id)).toEqual(['d', 'c', 'b'])
})

test('a Evolução mostra os spots abertos e os que já têm mãos jogadas, na ordem de aprender; os outros esperam', () => {
  const spots = [{ ...btn, id: 'a' }, btn, { ...btn, id: 'c' }]
  expect(ids(spotsNaEvolucao(spots, [spots[0]!], []))).toEqual(['a'])
  // Jogado antes de a jornada existir, e com o range aberto: sumir seria pior que aparecer vazio.
  expect(ids(spotsNaEvolucao(spots, [spots[0]!], [sessaoDe('estudo', 'e', 1, comRange(maos(1)))]))).toEqual(['a', btn.id])
})

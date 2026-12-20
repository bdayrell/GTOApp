import { describe, expect, test } from 'vitest'
import { carregarSpots, montarSpot, nomeDaAcao } from '../../src/domain/spot.ts'

const base = {
  id: 'teste',
  name: 'Spot de teste',
  format: 'cash-6max',
  stackBB: 100,
  ante: 0,
  hero: 'BB',
  history: [{ pos: 'UTG', action: 'raise', sizeBB: 2.5 }],
  actions: [{ id: 'fold' }, { id: 'call' }, { id: 'raise', sizeBB: 11, label: '3bet 11bb' }],
  default: 'fold',
  range: { raise: 'AA, A5s:0.5', call: 'KK, A5s:0.3' },
  source: 'teste',
  version: 1,
}
const montar = (mudancas: object = {}) => montarSpot('teste.yaml', { ...base, ...mudancas })

describe('frequências por mão', () => {
  test('A5s com 3bet 50% e call 30%: os 20% que sobram são fold', () => {
    const f = montar().grade['A5s']!
    expect(f.raise).toBe(0.5)
    expect(f.call).toBe(0.3)
    expect(f.fold).toBeCloseTo(0.2)
  })
  test('AA é 3bet 100%', () => expect(montar().grade['AA']).toEqual({ fold: 0, call: 0, raise: 1 }))
  test('72o não está listada: fold 100%', () =>
    expect(montar().grade['72o']).toEqual({ fold: 1, call: 0, raise: 0 }))
  test('toda mão soma 100%', () => {
    const grade = montar().grade
    expect(Object.keys(grade)).toHaveLength(169)
    for (const f of Object.values(grade)) expect(f.fold! + f.call! + f.raise!).toBeCloseTo(1)
  })
  test('3bet 70% e call 30% somam exatamente 100% e são aceitos', () => {
    const f = montar({ range: { raise: 'KQs:0.7', call: 'KQs:0.3' } }).grade['KQs']!
    expect(f.fold).toBe(0)
  })
})

describe('validações: a mensagem diz o arquivo e a mão', () => {
  test('A5s com 3bet 60% e call 60% soma 1.20', () =>
    expect(() => montar({ range: { raise: 'A5s:0.6', call: 'A5s:0.6' } })).toThrow(
      'teste.yaml: A5s soma 1.20, máximo 1',
    ))
  test('lista todas as mãos que passam de 100%, não só a primeira', () =>
    expect(() => montar({ range: { raise: 'AA, KK', call: 'AA, KK' } })).toThrow(/AA soma 2.00[\s\S]*KK soma 2.00/))
  test('notação inválida diz a ação e a posição', () =>
    expect(() => montar({ range: { call: 'JJ, A10s' } })).toThrow(/teste\.yaml: range de call: posição 5: "A10s"/))
  test('mão repetida na mesma ação', () =>
    expect(() => montar({ range: { call: 'JJ, JJ' } })).toThrow(/teste\.yaml: range de call.*JJ.*duas vezes/))
  test('range de call num spot que só tem fold e raise', () =>
    expect(() =>
      montar({ actions: [{ id: 'fold' }, { id: 'raise', sizeBB: 3 }] }),
    ).toThrow(/"call" não existe em actions/))
  test('default que não existe em actions', () =>
    expect(() =>
      montar({ actions: [{ id: 'call' }, { id: 'raise', sizeBB: 11 }] }),
    ).toThrow(/default "fold" não existe em actions/))
  test('ação repetida em actions', () =>
    expect(() => montar({ actions: [...base.actions, { id: 'call' }] })).toThrow(/"call" aparece duas vezes em actions/))
  test('id diferente do nome do arquivo', () =>
    expect(() => montar({ id: 'outro' })).toThrow(/"outro" não bate com o nome do arquivo/))
  test('campo com nome errado é recusado', () =>
    expect(() => montar({ herói: 'BB' })).toThrow(/teste\.yaml/))
  test('posição que não existe no 6-max', () => expect(() => montar({ hero: 'MP' })).toThrow(/hero/))
  test('dois arquivos com o mesmo id', () =>
    expect(() =>
      carregarSpots([
        { arquivo: 'teste.yaml', conteudo: base },
        { arquivo: 'teste.yml', conteudo: base },
      ]),
    ).toThrow(/"teste" se repete/))
  test('com vários arquivos errados, mostra o erro de todos', () =>
    expect(() =>
      carregarSpots([
        { arquivo: 'teste.yaml', conteudo: { ...base, hero: 'X' } },
        { arquivo: 'b.yaml', conteudo: { ...base, id: 'c' } },
      ]),
    ).toThrow(/teste\.yaml[\s\S]*b\.yaml/))
})

describe('nome da ação em linguagem de poker', () => {
  test('raise depois de um open é 3bet', () => expect(nomeDaAcao(montar(), 'raise')).toBe('3bet'))
  test('raise sem ação antes é open', () => expect(nomeDaAcao(montar({ history: [] }), 'raise')).toBe('open'))
  test('raise depois de open e 3bet é 4bet', () =>
    expect(
      nomeDaAcao(
        montar({
          hero: 'BTN',
          history: [
            { pos: 'BTN', action: 'raise', sizeBB: 2.5 },
            { pos: 'BB', action: 'raise', sizeBB: 11 },
          ],
        }),
        'raise',
      ),
    ).toBe('4bet'))
  test('fold é fold e call é call', () => {
    expect(nomeDaAcao(montar(), 'fold')).toBe('fold')
    expect(nomeDaAcao(montar(), 'call')).toBe('call')
  })
})

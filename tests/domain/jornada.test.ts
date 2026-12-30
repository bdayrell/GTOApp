import { describe, expect, test } from 'vitest'
import {
  anterioresDaTravessia,
  avaliarPasso,
  estadoDaJornada,
  focoDaJornada,
  lerJornada,
  maosDoPasso,
  naOrdem,
  valorDaFicha,
} from '../../src/domain/jornada.ts'
import type { PassoVencido, SessaoSalva } from '../../src/domain/progresso.ts'
import { acaoDominante } from '../../src/domain/simplificacao.ts'
import { criarSorteador } from '../../src/domain/sorteio.ts'
import { bbVsUtg, btnOpen, jogar, sessaoDe, vezes } from './ajuda.ts'

const DIA = 86_400_000
const btn = btnOpen('22+, A2s+, K9o+, QTo+, T9o', 'btn')
const utg = btnOpen('55+, ATs+, KJs+, AJo+, KQo', 'utg')
const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo', call: 'JJ-22, AQs-A6s, KJs-K9s, AQo-ATo, KQo-KJo' }, 'bb')
const co = btnOpen('33+, A5s+, A9o+, KTo+', 'co')
const spots = [btn, utg, bb, co]
const jornada = lerJornada({
  jornada: [
    { spot: 'btn', ficha: 10 },
    { spot: 'utg', ficha: 25, mistura: ['btn'] },
    { spot: 'bb', ficha: 50, duasPartes: true, mistura: ['btn', 'utg'] },
    { spot: 'co', ficha: 500, mistura: ['btn'], maisFraco: true },
  ],
})
const venceu = (...passos: string[]): PassoVencido[] =>
  passos.map((id) => ({ id, spot: id.split('/')[0]!, passo: id.split('/')[1]!, em: DIA, sessao: 's' }))
const estado = (vencidos: PassoVencido[], sessoes: SessaoSalva[] = [], agora = DIA) => estadoDaJornada(jornada, spots, vencidos, sessoes, agora)
const resumo = (vencidos: PassoVencido[]) => estado(vencidos).map((e) => `${e.spot.id} ${e.estado} ${e.atual ?? '-'}`)

describe('o arquivo da jornada', () => {
  const ids = (l: { id: string }[]) => l.map((s) => s.id)
  test('uma ordem só, em todas as telas; spot novo que não está nela vai para o fim em vez de sumir', () =>
    expect(ids(naOrdem([{ id: 'bb' }, { id: 'novo' }, { id: 'btn' }], jornada))).toEqual(['btn', 'bb', 'novo']))
  test('spot repetido é recusado', () =>
    expect(() => lerJornada({ jornada: [{ spot: 'btn', ficha: 10 }, { spot: 'btn', ficha: 25 }] })).toThrow(/btn aparece duas vezes/))
  test('misturar um spot que vem depois é recusado: ele ainda estaria fechado', () =>
    expect(() => lerJornada({ jornada: [{ spot: 'btn', ficha: 10, mistura: ['utg'] }, { spot: 'utg', ficha: 25 }] })).toThrow(/não vem antes/))
  test('arquivo sem a jornada é recusado', () => expect(() => lerJornada({})).toThrow(/jornada\.yaml/))
})

describe('do primeiro passo até abrir o próximo spot', () => {
  test('no começo só o open do BTN está aberto, na base; o resto está na névoa', () =>
    expect(resumo([])).toEqual(['btn aberto base', 'utg nevoa base', 'bb nevoa base', 'co nevoa base']))
  test('o primeiro spot não tem travessia: o cume já abre o segundo', () => {
    expect(resumo(venceu('btn/base', 'btn/subida'))[0]).toBe('btn aberto cume')
    expect(resumo(venceu('btn/base', 'btn/subida', 'btn/cume')).slice(0, 2)).toEqual(['btn dominado -', 'utg aberto base'])
  })
  test('do segundo em diante, só a travessia abre o próximo', () => {
    expect(resumo(venceu('btn/cume', 'utg/cume')).slice(1, 3)).toEqual(['utg aberto travessia', 'bb nevoa base'])
    expect(resumo(venceu('btn/cume', 'utg/travessia')).slice(1, 3)).toEqual(['utg dominado -', 'bb aberto base'])
  })
  test('contra open a base tem duas partes', () => {
    expect(estado([])[2]!.passos).toEqual(['base', 'base-2', 'subida', 'cume', 'travessia'])
    expect(resumo(venceu('btn/cume', 'utg/travessia', 'bb/base'))[2]).toBe('bb aberto base-2')
  })
  test('quem vence a subida direto não precisa voltar para a base', () => expect(resumo(venceu('btn/subida'))[0]).toBe('btn aberto cume'))
  test('spot novo no meio da jornada não fecha os que já estavam abertos', () =>
    expect(resumo(venceu('btn/cume', 'bb/base'))).toEqual(['btn dominado -', 'utg aberto base', 'bb aberto base-2', 'co nevoa base']))
  test('o spot fechado diz qual falta dominar', () => expect(estado(venceu('btn/cume'))[3]!.espera?.id).toBe('bb'))
  test('o Insane é uma medalha: não abre nada nem muda o passo', () => {
    const [b, u] = estado(venceu('btn/cume', 'btn/insane'))
    expect([b!.insane, b!.estado, u!.insane]).toEqual([true, 'dominado', false])
  })
})

describe('spot dominado sem treino', () => {
  const vencidos = venceu('btn/cume')
  test('13 dias parado ainda está quente; 14 já esfria, mas continua dominado', () => {
    expect(estado(vencidos, [], 14 * DIA)[0]).toMatchObject({ estado: 'dominado', semTreinar: null })
    expect(estado(vencidos, [], 15 * DIA)[0]).toMatchObject({ estado: 'dominado', semTreinar: 14 })
  })
  test('qualquer mão jogada nele esquenta de novo', () => {
    const ontem = sessaoDe('desafio', 'x', 14 * DIA, jogar(btn, ['AA', 'raise']).map((d) => ({ ...d, em: 14 * DIA })))
    expect(estado(vencidos, [ontem], 15 * DIA)[0]!.semTreinar).toBeNull()
  })
})

describe('o spot que o Início mostra', () => {
  test('o primeiro que falta dominar', () => expect(focoDaJornada(estado(venceu('btn/cume'))).spot.id).toBe('utg'))
  test('com tudo dominado, o que está há mais tempo sem treino', () => {
    const tudo = venceu('btn/cume', 'utg/travessia', 'bb/travessia', 'co/travessia')
    const sessoes = [btn, bb, co].map((s) => sessaoDe('desafio', s.id, 0, jogar(s, ['AA', 'raise']).map((d) => ({ ...d, em: 30 * DIA }))))
    expect(focoDaJornada(estado(tudo, sessoes, 31 * DIA)).spot.id).toBe('utg')
  })
})

describe('as mãos de cada passo', () => {
  const sortear = (passo: Parameters<typeof maosDoPasso>[0], spot = bb, anteriores = [btn, utg]) =>
    maosDoPasso(passo, spot, { duasPartes: true, anteriores }, criarSorteador(4))
  test('são 30, metade de fold', () => {
    for (const passo of ['base', 'base-2', 'subida', 'cume', 'insane'] as const) {
      const maos = sortear(passo)
      expect(maos).toHaveLength(30)
      expect(maos.filter((m) => acaoDominante(bb.simples[m.mao]!) === 'fold')).toHaveLength(15)
      expect(maos.every((m) => m.spot === 'bb')).toBe(true)
    }
  })
  test('base em duas partes: primeiro só offsuit, depois suited e pares', () => {
    expect(sortear('base').every((m) => m.mao.endsWith('o'))).toBe(true)
    expect(sortear('base-2').some((m) => m.mao.endsWith('o'))).toBe(false)
  })
  test('base de uma parte só mistura as duas', () => {
    const maos = maosDoPasso('base', btn, { duasPartes: false, anteriores: [] }, criarSorteador(4))
    expect(maos.some((m) => m.mao.endsWith('o'))).toBe(true)
    expect(maos.some((m) => m.mao.endsWith('s'))).toBe(true)
  })
  test('subida até 2 passos da troca de ação, cume até 1, insane só na troca', () => {
    const maisLonge = (passo: 'subida' | 'cume' | 'insane') => Math.max(...sortear(passo).map((m) => bb.niveis[m.mao]!))
    expect([maisLonge('subida'), maisLonge('cume'), maisLonge('insane')]).toEqual([3, 2, 1])
  })
  test('travessia: 15 do spot novo e 15 divididas entre os anteriores, embaralhadas', () => {
    const maos = sortear('travessia')
    const de = (id: string) => maos.filter((m) => m.spot === id).length
    expect([de('bb'), de('btn') + de('utg')]).toEqual([15, 15])
    expect(Math.abs(de('btn') - de('utg'))).toBe(1)
    expect(new Set(maos.slice(0, 10).map((m) => m.spot)).size).toBeGreaterThan(1)
  })
})

describe('quem volta na travessia', () => {
  const ids = (id: string, sessoes: SessaoSalva[] = []) => anterioresDaTravessia(id, jornada, spots, sessoes).map((s) => s.id)
  test('os da jornada; o CO soma o anterior em que você mais erra', () => {
    expect(ids('bb')).toEqual(['btn', 'utg'])
    const erraNoBB = [sessaoDe('desafio', 'a', 1, jogar(bb, ...vezes(4, 'KQo', 'fold'))), sessaoDe('desafio', 'b', 1, jogar(utg, ...vezes(4, 'AA', 'raise')))]
    expect(ids('co', erraNoBB)).toEqual(['btn', 'bb'])
  })
  test('sem nenhuma mão jogada, entra o primeiro da jornada', () => expect(ids('co')).toEqual(['btn', 'utg']))
})

describe('vencer um passo', () => {
  const maos = (spot: typeof btn, certas: number, total: number) => jogar(spot, ...vezes(certas, 'AA', 'raise'), ...vezes(total - certas, 'AA', 'fold'))
  test('24 de 30 vence a subida e o cume; 23 não, e diz que faltou 1', () => {
    expect(avaliarPasso('subida', 'btn', maos(btn, 24, 30))).toMatchObject({ venceu: true, faltaram: 0 })
    expect(avaliarPasso('cume', 'btn', maos(btn, 23, 30))).toMatchObject({ venceu: false, faltaram: 1 })
  })
  test('a base não tem mínimo: vence quem joga as 30 mãos', () => expect(avaliarPasso('base', 'btn', maos(btn, 3, 30))!.venceu).toBe(true))
  test('parar no meio não conta como tentativa', () => {
    expect(avaliarPasso('base', 'btn', maos(btn, 29, 29))).toBeNull()
    expect(avaliarPasso('subida', 'btn', maos(btn, 24, 24))).toBeNull()
  })
  test('na travessia, 24 no total não bastam com só 10 de 15 no spot novo', () => {
    const jogo = (novas: number, antigas: number) => [...maos(utg, novas, 15), ...maos(btn, antigas, 15)]
    expect(avaliarPasso('travessia', 'utg', jogo(10, 15))).toMatchObject({ venceu: false, faltaram: 0, faltaramNoNovo: 1 })
    expect(avaliarPasso('travessia', 'utg', jogo(11, 13))).toMatchObject({ venceu: true })
  })
})

test('ficha: 500 e 25K, como na mesa', () => expect([500, 25_000].map(valorDaFicha)).toEqual(['500', '25K']))

import { describe, expect, test } from 'vitest'
import { foiAteOFim, MAOS_DO_DESAFIO, sortearDesafio } from '../../src/domain/desafio.ts'
import { combosDaMao } from '../../src/domain/maos.ts'
import { acaoDominante } from '../../src/domain/simplificacao.ts'
import { criarSorteador } from '../../src/domain/sorteio.ts'
import type { SpotDeTreino } from '../../src/domain/spot-de-treino.ts'
import { bbVsUtg, btnOpen } from './ajuda.ts'

const bb = bbVsUtg({ raise: 'QQ+, AKs, AKo, A5s, A4s', call: 'JJ-22, AQs-A6s, KJs-K9s, T9s, 98s, AQo-ATo' })
const btn = btnOpen('22+, A2s+, K9o+, T8s+')
const sb = btnOpen('55+, A7s+, KTo+', 'sb-open')

const SEMENTES = Array.from({ length: 50 }, (_, i) => i)
const desafio = (spots: SpotDeTreino[], semente = 1) => sortearDesafio(spots, criarSorteador(semente))
const contar = (spots: SpotDeTreino[], semente = 1) => {
  const c = { fold: 0, call: 0, raise: 0 }
  for (const m of desafio(spots, semente)) c[acaoDominante(spots.find((s) => s.id === m.spot)!.simples[m.mao]!)]++
  return c
}

describe('mãos do desafio', () => {
  test('30 mãos no BB vs UTG: 15 de fold, 8 de call e 7 de 3bet', () => {
    expect(MAOS_DO_DESAFIO).toBe(30)
    for (const s of SEMENTES) expect(contar([bb], s)).toEqual({ fold: 15, call: 8, raise: 7 })
  })
  test('30 mãos no open do BTN: 15 de fold e 15 de open', () => {
    for (const s of SEMENTES) expect(contar([btn], s)).toEqual({ fold: 15, call: 0, raise: 15 })
  })
  test('com 2 ou 3 spots continua com 15 de fold', () => {
    for (const s of SEMENTES) {
      expect(contar([bb, btn], s).fold).toBe(15)
      expect(contar([bb, btn, sb], s).fold).toBe(15)
    }
  })
  test('com 3 spots, cada um recebe 10 mãos, 5 de fold', () => {
    for (const spot of [bb, btn, sb]) {
      const dele = desafio([bb, btn, sb]).filter((m) => m.spot === spot.id)
      expect(dele).toHaveLength(10)
      expect(dele.filter((m) => acaoDominante(spot.simples[m.mao]!) === 'fold')).toHaveLength(5)
    }
  })
  test('Hard, a dificuldade que vem marcada: só cai mão até o nível 2 de borda, 72o nunca aparece', () => {
    for (const s of SEMENTES) {
      for (const { mao } of desafio([bb], s)) {
        expect(bb.niveis[mao]).not.toBeNull()
        expect(bb.niveis[mao]!).toBeLessThanOrEqual(2)
      }
    }
  })
  test('não repete mão de fold enquanto houver outra que ainda não saiu', () => {
    for (const s of SEMENTES) {
      const folds = desafio([bb], s).filter((m) => acaoDominante(bb.simples[m.mao]!) === 'fold').map((m) => m.mao)
      expect(new Set(folds).size).toBe(15)
    }
  })
  test('range curto (open só com KK+): sobram AA e KK de open, QQ e JJ de fold, e cada uma sai 7 ou 8 vezes', () => {
    const curto = btnOpen('KK+')
    const contagem = new Map<string, number>()
    for (const { mao } of desafio([curto])) contagem.set(mao, (contagem.get(mao) ?? 0) + 1)
    expect([...contagem.keys()].sort()).toEqual(['AA', 'JJ', 'KK', 'QQ'])
    for (const n of contagem.values()) expect([7, 8]).toContain(n)
  })
  test('a ordem não entrega a resposta: fold e jogo não ficam se alternando', () => {
    const sequencia = (s: number) => desafio([btn], s).map((m) => acaoDominante(btn.simples[m.mao]!))
    const alternadas = SEMENTES.filter((s) => sequencia(s).every((a, i, l) => i === 0 || a !== l[i - 1]))
    expect(alternadas).toEqual([])
    expect(sequencia(1)).not.toEqual(sequencia(2))
  })
  test('as cartas são um combo da mão, e a mesma semente dá o mesmo desafio', () => {
    for (const { mao, cartas } of desafio([bb])) expect(combosDaMao(mao)).toContainEqual(cartas)
    expect(desafio([bb, btn], 9)).toEqual(desafio([bb, btn], 9))
  })
  test('spot com call que nunca paga perto da borda: as mãos de jogo viram todas 3bet', () =>
    expect(contar([bbVsUtg({ raise: 'TT+, AQs+' })])).toEqual({ fold: 15, call: 0, raise: 15 }))
  test('range 100% fold não tem borda: só o desafio Easy começa', () => {
    const soFold = bbVsUtg({}, 'so-fold')
    expect(() => desafio([bb, soFold])).toThrow(/borda/)
    expect(sortearDesafio([bb, soFold], criarSorteador(1), 30, 0)).toHaveLength(30)
  })
  test('Easy: qualquer mão pode cair, mas metade continua sendo de fold', () => {
    const maos = SEMENTES.flatMap((s) => {
      const d = sortearDesafio([bb], criarSorteador(s), 30, 0)
      expect(d.filter((m) => acaoDominante(bb.simples[m.mao]!) === 'fold')).toHaveLength(15)
      return d.map((m) => m.mao)
    })
    expect(maos).toContain('72o')
  })
  test('Insane: só cai mão colada na mudança', () => {
    for (const { mao } of sortearDesafio([bb], criarSorteador(1), 60, 1)) expect(bb.niveis[mao]).toBe(1)
  })
  test('100 mãos: 50 de fold e 50 de jogo; menos que o pedido não é desafio inteiro', () => {
    const maos = sortearDesafio([btn], criarSorteador(1), 100)
    expect(maos).toHaveLength(100)
    expect(maos.filter((m) => acaoDominante(btn.simples[m.mao]!) === 'fold')).toHaveLength(50)
    expect(foiAteOFim({ decisoes: maos.slice(0, 40), total: 100 })).toBe(false)
    expect(foiAteOFim({ decisoes: maos.slice(0, 20), total: 20 })).toBe(true)
    expect(foiAteOFim({ decisoes: maos.slice(0, 29) })).toBe(false)
  })
})

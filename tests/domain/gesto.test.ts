import { describe, expect, test } from 'vitest'
import { LIMITE_DO_ARRASTO_PX, lerArrasto } from '../../src/domain/gesto.ts'
import type { IdAcao } from '../../src/domain/spot.ts'

const bbVsOpen: IdAcao[] = ['fold', 'call', 'raise']
const rfi: IdAcao[] = ['fold', 'raise']
const longe = LIMITE_DO_ARRASTO_PX + 1
const perto = LIMITE_DO_ARRASTO_PX - 1

describe('arrastar as cartas', () => {
  test('esquerda é fold, direita é call, para cima é raise', () => {
    expect(lerArrasto(-longe, 0, bbVsOpen)).toMatchObject({ acao: 'fold', responde: true })
    expect(lerArrasto(longe, 0, bbVsOpen)).toMatchObject({ acao: 'call', responde: true })
    expect(lerArrasto(0, -longe, bbVsOpen)).toMatchObject({ acao: 'raise', responde: true })
  })
  test('arrasto curto mostra a ação mas não responde: soltar cancela', () => {
    expect(lerArrasto(-perto, 0, bbVsOpen)).toMatchObject({ acao: 'fold', responde: false })
    expect(lerArrasto(0, -perto, bbVsOpen)).toMatchObject({ acao: 'raise', responde: false })
  })
  test('100 px ainda é ensaio: só responde depois de 120, para não responder sem querer', () => {
    expect(lerArrasto(-100, 0, bbVsOpen).responde).toBe(false)
    expect(lerArrasto(-125, 0, bbVsOpen).responde).toBe(true)
  })
  test('open do BTN não tem call: arrastar para a direita não responde, por mais longe que vá', () =>
    expect(lerArrasto(300, 0, rfi)).toMatchObject({ acao: null, responde: false }))
  test('na diagonal vale a direção em que o dedo andou mais', () => {
    expect(lerArrasto(80, -100, bbVsOpen).acao).toBe('raise')
    expect(lerArrasto(100, -80, bbVsOpen).acao).toBe('call')
  })
  test('puxar para baixo não é ação nenhuma', () => {
    expect(lerArrasto(0, 200, bbVsOpen)).toMatchObject({ acao: null, responde: false })
    expect(lerArrasto(-70, 200, bbVsOpen)).toMatchObject({ acao: null, responde: false })
  })
  test('all-in não tem gesto: num spot de fold ou all-in, só o fold responde arrastando', () => {
    const push = ['fold', 'allin'] as unknown as IdAcao[]
    const alcancadas = [[-200, 0], [200, 0], [0, -200], [0, 200]].map(([x, y]) => lerArrasto(x!, y!, push).acao)
    expect(alcancadas).toEqual(['fold', null, null, null])
  })
})

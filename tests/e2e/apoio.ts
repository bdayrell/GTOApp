import { expect, test as base, type Page } from '@playwright/test'
import type { Preferencias } from '../../src/storage/preferencias.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'
import { deListas, type Listas, type Progresso } from '../../src/storage/progresso.ts'

/** Os testes do treino livre não esperam a jornada: abrem com todos os spots. A jornada tem os dela, em jornada.spec.ts. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await comPreferencias(page, {})
    await use(page)
  },
})

/** Abre o app como quem já escolheu estas preferências antes. Vale a última chamada; recarregar não desfaz o que o teste mudar. */
export async function comPreferencias(page: Page, prefs: Partial<Preferencias>) {
  await page.addInitScript(
    ([texto, vez]) => {
      if (Number(localStorage.getItem('teste:preferencias')) >= vez) return
      localStorage.setItem('treino-preflop:preferencias', texto)
      localStorage.setItem('teste:preferencias', String(vez))
    },
    [JSON.stringify({ todosAbertos: true, ...prefs }), ++vezes] as const,
  )
}
let vezes = 0

export async function iniciar(page: Page) {
  await page.getByRole('button', { name: 'Iniciar' }).click()
  await expect(page.locator('.arena')).toBeVisible()
}

/** O que está no banco do navegador, lido direto dele. */
export async function progressoSalvo(page: Page): Promise<Progresso> {
  const listas = await page.evaluate(async () => {
    const pronto = <T>(r: IDBRequest<T>) => new Promise<T>((certo, errado) => ((r.onsuccess = () => certo(r.result)), (r.onerror = () => errado(r.error))))
    const db = await pronto(indexedDB.open('treino-preflop'))
    const t = db.transaction(['sessoes', 'maos', 'passos'])
    const [sessoes, maos, passos] = await Promise.all(['sessoes', 'maos', 'passos'].map((l) => pronto(t.objectStore(l).getAll())))
    db.close()
    return { sessoes, maos, passos }
  })
  return deListas(listas as Listas)
}
export const sessoesSalvas = async (page: Page): Promise<SessaoSalva[]> => (await progressoSalvo(page)).sessoes

/** "8/30": a mão na mesa e o total. A tela só mostra a trilha; o número está no nome dela, para leitor de tela. */
export const naMao = (page: Page, numero: string, opcoes?: { timeout: number }) =>
  expect(page.locator('.andamento')).toHaveAccessibleName(`Mão ${numero}. Rever as mãos`, opcoes)

interface Ponto { x: number; y: number }

/** Dedo que encosta, anda em passos e solta. Devolve a função que solta, para olhar a tela no meio do gesto. */
export async function arrastar(page: Page, de: Ponto, dx: number, dy: number, { soltar = true } = {}) {
  const cdp = await page.context().newCDPSession(page)
  const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: Ponto) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] })
  await toque('touchStart', de)
  for (let i = 1; i <= 8; i++) await toque('touchMove', { x: de.x + (dx * i) / 8, y: de.y + (dy * i) / 8 })
  if (soltar) await toque('touchEnd')
  return () => toque('touchEnd')
}

export async function centro(page: Page, seletor: string): Promise<Ponto> {
  const c = (await page.locator(seletor).boundingBox())!
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 }
}

export const arrastarCartas = async (page: Page, dx: number, dy: number, opcoes?: { soltar: boolean }) =>
  arrastar(page, await centro(page, '.cartas'), dx, dy, opcoes)

export const semSobraNaLargura = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

/** Dedo de verdade: o navegador decide se rola a página, o carrossel ou nada. */
export async function deslizar(page: Page, x: number, y: number, dx: number, dy: number) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.synthesizeScrollGesture', {
    x, y, xDistance: dx, yDistance: dy, gestureSourceType: 'touch', speed: 1200, preventFling: false,
  })
}

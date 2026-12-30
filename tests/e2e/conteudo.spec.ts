import { expect } from '@playwright/test'
import { lerDados } from '../../build/ler-dados.ts'
import { lerConfig } from '../../src/domain/config.ts'
import { lerJornada, naOrdem } from '../../src/domain/jornada.ts'
import { chegadaDe, prepararSpot } from '../../src/domain/spot-de-treino.ts'
import { carregarSpots, rotuloDaAcao } from '../../src/domain/spot.ts'
import { comPreferencias, iniciar, semSobraNaLargura, test } from './apoio.ts'

/** Os spots de verdade, os de data/spots, no celular mais estreito. */
test.use({ baseURL: 'http://localhost:4174', viewport: { width: 360, height: 640 } })

const dados = lerDados(process.cwd())
const config = lerConfig(dados.config)
const SPOTS = carregarSpots(dados.spots).map((s) => prepararSpot(s, config))

for (const spot of SPOTS) {
  test(`${spot.name}: a grade abre e os botões cabem lado a lado`, async ({ page }) => {
    await page.goto(`/#/spot/${spot.id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(spot.name)
    await expect(page.locator('.grade .celula')).toHaveCount(169)
    await semSobraNaLargura(page)

    await comPreferencias(page, { dificuldade: 0, total: 10 })
    await page.getByRole('button', { name: 'Treinar este spot' }).click()
    const botoes = page.locator('.botoes .acao')
    await expect(botoes).toHaveCount(spot.actions.length)
    const caixas = await Promise.all((await botoes.all()).map((b) => b.boundingBox()))
    expect(new Set(caixas.map((c) => c!.y)).size).toBe(1)
    for (const { id } of spot.actions) await expect(page.locator('.botoes')).toContainText(rotuloDaAcao(spot, id))
    await semSobraNaLargura(page)
  })
}

test('a lista de spots, as fichas do treino livre e as da Evolução seguem a mesma ordem: BTN, UTG, BB vs BTN, BTN vs UTG...', async ({ page }) => {
  const ordem = naOrdem(SPOTS, lerJornada(dados.jornada)).map((s) => s.name)
  await page.goto('/#/spots')
  await expect(page.locator('.faixa b')).toHaveText(ordem)
  await page.goto('/#/livre')
  await expect(page.getByRole('checkbox')).toHaveCount(ordem.length)
  expect(await page.getByRole('checkbox').evaluateAll((fs) => fs.map((f) => f.getAttribute('aria-label')))).toEqual(ordem)
  await page.goto('/#/evolucao')
  await expect(page.locator('.nomes h1')).toHaveText(['Todos os spots', ...ordem])
})

test('contra o 3bet, a mão que o UTG não abre aparece apagada', async ({ page }) => {
  const spot = SPOTS.find((s) => s.id === 'utg-vs-btn-3bet-100bb')!
  expect(chegadaDe(spot, '72o')).toBe(0)
  await page.goto(`/#/spot/${spot.id}`)
  await expect(page.locator('[data-mao="72o"]')).toHaveClass(/fora/)
  await expect(page.locator('[data-mao="AA"]')).not.toHaveClass(/fora/)
  await page.locator('[data-mao="72o"]').click()
  await expect(page.locator('.leitura')).toContainText('Você não abre esta mão')
  await expect(page.locator('.legenda')).toContainText('Você não abre')
})

test('as nove fichas cabem na mesa, uma sem cobrir a outra, e um treino com todas começa', async ({ page }) => {
  await comPreferencias(page, { spots: null })
  await page.goto('/?seed=7#/livre')
  await expect(page.getByRole('checkbox')).toHaveCount(9)
  const caixas = await Promise.all((await page.getByRole('checkbox').all()).map(async (f) => (await f.boundingBox())!))
  const ir = (await page.getByRole('button', { name: 'Iniciar' }).boundingBox())!
  for (const [i, a] of caixas.entries()) {
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(a.x + a.width).toBeLessThanOrEqual(360)
    expect(a.y + a.height).toBeLessThanOrEqual(ir.y + 1)
    for (const b of caixas.slice(i + 1)) {
      const separadas = a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1
      expect(separadas).toBe(true)
    }
  }
  await iniciar(page)
})

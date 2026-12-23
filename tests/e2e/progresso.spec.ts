import { expect, test, type Page } from '@playwright/test'

/** Joga sempre raise: garante erros, porque nenhum range abre ou dá 3bet com tudo. */
async function jogar(page: Page, maos: number) {
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Livre' }).click()
  await page.getByRole('checkbox', { name: /Avançar sozinho/ }).uncheck()
  await page.getByRole('button', { name: 'Treinar' }).click()
  for (let i = 0; i < maos; i++) {
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao').last().click()
    await expect(page.locator('.resposta')).toContainText(/Erro|Melhor|aceita/)
    await page.waitForTimeout(300)
    if (i < maos - 1) await page.getByRole('button', { name: 'Próxima' }).click()
  }
}

const maosNoProgresso = async (page: Page) => {
  await page.goto('/#/progresso')
  await expect(page.getByRole('heading', { name: 'Progresso' })).toBeVisible()
  const textos = await page.locator('.linha small').allTextContents()
  return textos.reduce((soma, t) => soma + Number(/^(\d+) mão|^(\d+) mãos/.exec(t)?.[0].split(' ')[0] ?? 0), 0)
}

test('relatório: placar, direção do erro em frase e mãos para estudar com a grade', async ({ page }) => {
  await jogar(page, 6)
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.locator('.frases')).toContainText(/erro/)
  await page.locator('.estudo').first().click()
  await expect(page.locator('.estudo-grade .celula.destaque')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await page.screenshot({ path: 'test-results/relatorio.png' })
  await page.reload()
  await expect(page.getByRole('heading', { name: /Fim da sessão/ })).toBeVisible()
})

test('jogar e recarregar no meio da sessão: o progresso continua lá', async ({ page }) => {
  await jogar(page, 4)
  await page.reload()
  expect(await maosNoProgresso(page)).toBe(4)
})

test('mapa de calor mostra as mãos erradas', async ({ page }) => {
  await jogar(page, 6)
  expect(await maosNoProgresso(page)).toBe(6)
  await page.screenshot({ path: 'test-results/progresso.png' })
  await page.locator('.linha', { has: page.locator('.parcela') }).first().click()
  await expect(page.locator('.celula')).toHaveCount(169)
  await page.locator('.celula:not(.nunca)').first().click()
  await expect(page.locator('.detalhe')).toContainText(/em \d+ ve/)
  await page.screenshot({ path: 'test-results/calor.png', fullPage: true })
})

test('exportar e importar num navegador limpo', async ({ page, browser }) => {
  await jogar(page, 3)
  expect(await maosNoProgresso(page)).toBe(3)
  const espera = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar' }).click()
  const arquivo = await (await espera).path()

  const limpo = await browser.newContext({ baseURL: 'http://localhost:4173', viewport: { width: 360, height: 740 } })
  const outra = await limpo.newPage()
  expect(await maosNoProgresso(outra)).toBe(0)
  await outra.locator('input[type=file]').setInputFiles({
    name: 'progresso.json', mimeType: 'application/json', buffer: await (await import('node:fs/promises')).readFile(arquivo),
  })
  await expect(outra.getByRole('status')).toContainText('1 sessão')
  expect(await maosNoProgresso(outra)).toBe(3)
  await outra.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('oi') })
  await expect(outra.getByRole('status')).toContainText('não é um arquivo de progresso')
  await limpo.close()
})

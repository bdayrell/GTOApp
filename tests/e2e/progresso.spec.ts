import { expect, test, type Page } from '@playwright/test'
import { comPreferencias, iniciar } from './apoio.ts'

/** Joga sempre raise: garante erros, porque nenhum range abre ou dá 3bet com tudo. */
async function jogar(page: Page, maos: number) {
  await comPreferencias(page, { avancar: false, total: 0 })
  await page.goto('/?seed=42')
  await iniciar(page)
  for (let i = 0; i < maos; i++) {
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao').last().click()
    await expect(page.locator('.resposta')).toContainText(/Erro|Melhor|aceita/)
    await page.waitForTimeout(300)
    if (i < maos - 1) await page.getByRole('button', { name: 'Próxima' }).click()
  }
}

const maosNoProgresso = async (page: Page) => {
  await page.goto('/#/evolucao')
  await expect(page.getByRole('heading', { name: 'Evolução' })).toBeVisible()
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

test('progresso do spot: tendência em taxa, mapa de erros por direção e período', async ({ page }) => {
  await jogar(page, 6)
  expect(await maosNoProgresso(page)).toBe(6)
  await page.screenshot({ path: 'test-results/progresso.png' })
  await page.locator('.linha', { has: page.locator('.parcela') }).first().click()
  await expect(page.locator('.veredito')).toContainText(/Você está (tight|loose)|empatados/)
  await expect(page.locator('.taxa.tight')).toContainText(/\d+ de \d+/)
  await expect(page.locator('.celula')).toHaveCount(169)
  await page.locator('.celula:not(.nunca)').first().click()
  await expect(page.locator('.detalhe')).toContainText(/em \d+ ve/)
  await page.screenshot({ path: 'test-results/progresso-spot.png', fullPage: true })
  await page.getByRole('button', { name: '7 dias' }).click()
  await expect(page.locator('.veredito')).toBeVisible()
})

test('treinar estas mãos: começa uma sessão só com as mãos erradas do spot', async ({ page }) => {
  await jogar(page, 8)
  await page.goto('/#/evolucao')
  await page.locator('.linha', { has: page.locator('.parcela') }).first().click()
  const lista = (await page.locator('.maos-para-treinar').textContent())!.split(' · ')
  const nomeDoSpot = await page.getByRole('heading', { level: 1 }).textContent()
  await page.getByRole('button', { name: /^Treinar (esta mão|estas \d+ mãos)/ }).click()
  await expect(page.locator('.barra')).toContainText(nomeDoSpot!)
  if ((await page.getByRole('button', { name: 'Range' }).getAttribute('aria-pressed')) !== 'true') {
    await page.getByRole('button', { name: 'Range' }).click()
  }
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao').first().click()
    expect(lista).toContain(await page.locator('.celula.destaque').getAttribute('data-mao'))
    // "Avançar sozinho" está desligado, então a próxima mão espera o toque.
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: 'Próxima' }).click()
  }
})

test('exportar e importar num navegador limpo', async ({ page, browser }) => {
  await jogar(page, 3)
  expect(await maosNoProgresso(page)).toBe(3)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  const espera = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar' }).click()
  const arquivo = await (await espera).path()

  const limpo = await browser.newContext({ baseURL: 'http://localhost:4173', viewport: { width: 360, height: 740 } })
  const outra = await limpo.newPage()
  expect(await maosNoProgresso(outra)).toBe(0)
  await outra.getByRole('link', { name: 'Ajustes' }).click()
  await outra.locator('input[type=file]').setInputFiles({
    name: 'progresso.json', mimeType: 'application/json', buffer: await (await import('node:fs/promises')).readFile(arquivo),
  })
  await expect(outra.getByRole('status')).toContainText('1 sessão')
  expect(await maosNoProgresso(outra)).toBe(3)
  await outra.getByRole('link', { name: 'Ajustes' }).click()
  await outra.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('oi') })
  await expect(outra.getByRole('status')).toContainText('não é um arquivo de progresso')
  await limpo.close()
})

import { expect, test, type Page } from '@playwright/test'

const botoes = (page: Page) => page.locator('.acoes button')

async function jogarUmaMao(page: Page) {
  await page.waitForTimeout(300)
  await botoes(page).first().click()
  await expect(page.getByRole('status')).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.waitForTimeout(300)
}

test('jogar 5 mãos em 360x740: botões grandes embaixo, feedback com grade, e fim no relatório', async ({ page }) => {
  await page.goto('/?seed=42')
  await page.screenshot({ path: 'test-results/inicio.png' })
  await page.getByRole('button', { name: 'Livre' }).click()
  await page.getByRole('button', { name: 'Treinar' }).click()

  for (let i = 1; i <= 5; i++) {
    await expect(page.locator('.barra')).toContainText(String(i))
    await expect(page.locator('.carta')).toHaveCount(2)
    for (const botao of await botoes(page).all()) {
      const caixa = (await botao.boundingBox())!
      expect(caixa.height).toBeGreaterThanOrEqual(48)
      expect(caixa.y).toBeGreaterThan(370)
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(740)
    }
    await page.screenshot({ path: `test-results/mao-${i}.png` })
    await jogarUmaMao(page)
    await expect(page.locator('.celula.destaque')).toHaveCount(1)
    const avancar = (await botoes(page).first().boundingBox())!
    expect(avancar.y + avancar.height).toBeLessThanOrEqual(740)
    await page.screenshot({ path: `test-results/feedback-${i}.png` })
    if (i < 5) await page.getByRole('button', { name: 'Próxima mão' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('heading', { name: /Fim da sessão/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('sessão de 10 mãos termina sozinha no relatório', async ({ page }) => {
  await page.goto('/?seed=7')
  await page.getByRole('button', { name: 'Difícil' }).click()
  await page.getByRole('button', { name: '10', exact: true }).click()
  await page.getByRole('button', { name: 'Treinar' }).click()
  for (let i = 1; i <= 10; i++) {
    await jogarUmaMao(page)
    await page.getByRole('button', { name: i < 10 ? 'Próxima mão' : 'Ver relatório' }).click()
  }
  await expect(page.getByRole('heading', { name: /Fim da sessão/ })).toBeVisible()
})

test('sem nenhum spot marcado, o app avisa e não começa', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Limpar' }).click()
  await expect(page.getByRole('button', { name: 'Treinar' })).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('pelo menos um spot')
})

test('voltar no meio do treino não perde a sessão', async ({ page }) => {
  await page.goto('/?seed=1')
  await page.getByRole('button', { name: 'Treinar' }).click()
  await jogarUmaMao(page)
  await page.goBack()
  await page.getByText('Continuar').click()
  await expect(page.getByRole('status')).toBeVisible()
})

test('em tela baixa (360x560), os botões continuam visíveis na decisão e no feedback', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 })
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Treinar' }).click()
  await expect(botoes(page).first()).toBeInViewport({ ratio: 1 })
  await jogarUmaMao(page)
  await expect(page.getByRole('button', { name: 'Próxima mão' })).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: 'test-results/tela-baixa.png' })
})

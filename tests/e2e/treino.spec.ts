import { expect, test, type Page } from '@playwright/test'
import { comPreferencias, iniciar } from './apoio.ts'

const acoes = (page: Page) => page.locator('.botoes .acao')
const resposta = (page: Page) => page.locator('.resposta')
const numero = async (page: Page) => Number((await page.locator('.barra b').textContent())!.split('/')[0])

async function responder(page: Page, qual: 'first' | 'last' = 'first') {
  await page.waitForTimeout(300)
  await acoes(page)[qual]().click()
  await expect(resposta(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.waitForTimeout(300)
}

test('5 mãos em 360x740 sem avançar sozinho: botões grandes embaixo, nota em cada botão, e fim no relatório', async ({
  page,
}) => {
  await comPreferencias(page, { avancar: false, total: 0 })
  await page.goto('/?seed=42')
  await iniciar(page)

  for (let i = 1; i <= 5; i++) {
    await expect(page.locator('.barra')).toContainText(String(i))
    await expect(page.locator('.carta')).toHaveCount(2)
    for (const botao of await acoes(page).all()) {
      const caixa = (await botao.boundingBox())!
      expect(caixa.height).toBeGreaterThanOrEqual(48)
      expect(caixa.y).toBeGreaterThan(370)
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(740)
    }
    await responder(page)
    // A tela não troca: a mesa continua lá, e cada botão mostra a própria nota.
    await expect(page.locator('.mesa')).toBeVisible()
    for (const botao of await acoes(page).all()) await expect(botao.locator('.sinal')).toHaveText(/✓✓|✓|✗/)
    const proxima = page.getByRole('button', { name: 'Próxima' })
    const caixa = (await proxima.boundingBox())!
    expect(caixa.y + caixa.height).toBeLessThanOrEqual(740)
    await page.screenshot({ path: `test-results/resposta-${i}.png` })
    if (i < 5) await proxima.click()
  }
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('heading', { name: /Fim da sessão/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('range aberto: grade, mesa compacta e botões cabem em 360x740, e a mão só ganha destaque depois de responder', async ({
  page,
}) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await page.getByRole('button', { name: 'Range' }).click()
  await expect(page.locator('.painel-range .celula')).toHaveCount(169)
  await expect(page.locator('.mesa-compacta')).toBeVisible()
  await expect(page.locator('.celula.destaque')).toHaveCount(0)
  await expect(acoes(page).first()).toBeInViewport({ ratio: 1 })
  await responder(page)
  await expect(page.locator('.celula.destaque')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Próxima' })).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: 'test-results/range-aberto.png' })
  // O app lembra que o range ficou aberto.
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await page.goto('/?seed=42')
  await iniciar(page)
  await expect(page.getByRole('button', { name: 'Range' })).toHaveAttribute('aria-pressed', 'true')
})

test('avançar sozinho: acerto segue em seguida; erro mostra Pausar e, pausado, espera Próxima', async ({ page }) => {
  await comPreferencias(page, { total: 0 })
  await page.goto('/?seed=42')
  await iniciar(page)
  let viuAcerto = false
  let viuErro = false
  for (let i = 0; i < 30 && !(viuAcerto && viuErro); i++) {
    const antes = await numero(page)
    await responder(page)
    const errou = (await resposta(page).textContent())!.includes('Erro')
    if (errou && !viuErro) {
      viuErro = true
      await page.getByRole('button', { name: 'Pausar' }).click()
      await page.waitForTimeout(3500)
      expect(await numero(page)).toBe(antes)
      await page.getByRole('button', { name: 'Próxima' }).click()
    } else {
      if (!errou) viuAcerto = true
      await expect.poll(() => numero(page), { timeout: 5000 }).toBe(antes + 1)
    }
  }
  expect([viuAcerto, viuErro]).toEqual([true, true])
})

test('voltar revê a mão anterior com a nota, sem deixar responder de novo', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await expect(page.getByRole('button', { name: '‹ Voltar' })).toBeDisabled()
  await responder(page)
  const cartasDaPrimeira = await page.locator('.carta').allTextContents()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await page.getByRole('button', { name: '‹ Voltar' }).click()
  await expect(page.locator('.barra')).toContainText('revendo')
  expect(await page.locator('.carta').allTextContents()).toEqual(cartasDaPrimeira)
  for (const botao of await acoes(page).all()) await expect(botao).toBeDisabled()
  await expect(resposta(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.getByRole('button', { name: 'Mão atual ›' }).click()
  await expect(page.locator('.barra')).not.toContainText('revendo')
  await expect(acoes(page).first()).toBeEnabled()
})

test('voltar do navegador no meio do treino não perde a sessão', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=1')
  await iniciar(page)
  await responder(page)
  await page.goBack()
  await page.getByText('Continuar').click()
  await expect(resposta(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
})

test('em tela baixa (360x560), os botões continuam visíveis antes e depois de responder', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 })
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await expect(acoes(page).first()).toBeInViewport({ ratio: 1 })
  await responder(page)
  await expect(page.getByRole('button', { name: 'Próxima' })).toBeInViewport({ ratio: 1 })
  // O lugar do herói não fica atrás dos botões.
  const heroi = (await page.locator('.lugar.heroi').boundingBox())!
  expect(heroi.y + heroi.height).toBeLessThanOrEqual((await page.locator('.acoes').boundingBox())!.y)
  // Nenhuma ficha fica atrás das cartas.
  const cartas = (await page.locator('.cartas').boundingBox())!
  for (const ficha of await page.locator('.aposta').all()) {
    const f = (await ficha.boundingBox())!
    const separadas = f.x + f.width <= cartas.x || cartas.x + cartas.width <= f.x || f.y + f.height <= cartas.y || cartas.y + cartas.height <= f.y
    expect(separadas).toBe(true)
  }
  await page.screenshot({ path: 'test-results/tela-baixa.png' })
})

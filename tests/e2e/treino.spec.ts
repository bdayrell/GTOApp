import { expect, test, type Page } from '@playwright/test'

const acoes = (page: Page) => page.locator('.botoes .acao')
const resposta = (page: Page) => page.locator('.resposta')
const numero = async (page: Page) => Number((await page.locator('.barra b').textContent())!.split('/')[0])

/** Desliga "Avançar sozinho" na tela inicial. */
async function manual(page: Page) {
  await page.getByRole('checkbox', { name: /Avançar sozinho/ }).uncheck()
}

async function responder(page: Page, qual: 'first' | 'last' = 'first') {
  await page.waitForTimeout(300)
  await acoes(page)[qual]().click()
  await expect(resposta(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.waitForTimeout(300)
}

test('5 mãos em 360x740 sem avançar sozinho: botões grandes embaixo, nota em cada botão, e fim no relatório', async ({
  page,
}) => {
  await page.goto('/?seed=42')
  await manual(page)
  await page.getByRole('button', { name: 'Livre' }).click()
  await page.getByRole('button', { name: 'Treinar' }).click()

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
  await page.goto('/?seed=42')
  await manual(page)
  await page.getByRole('button', { name: 'Treinar' }).click()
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
  await page.getByRole('button', { name: 'Treinar' }).click()
  await expect(page.getByRole('button', { name: 'Range' })).toHaveAttribute('aria-pressed', 'true')
})

test('avançar sozinho: acerto segue em seguida; erro mostra Pausar e, pausado, espera Próxima', async ({ page }) => {
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Livre' }).click()
  await page.getByRole('button', { name: 'Treinar' }).click()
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
  await page.goto('/?seed=42')
  await manual(page)
  await page.getByRole('button', { name: 'Treinar' }).click()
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

test('modo prova: sem range, sem nota e sem voltar; 10 mãos seguidas e o relatório no fim', async ({ page }) => {
  await page.goto('/?seed=7')
  await page.getByRole('button', { name: 'No fim (prova)' }).click()
  await page.getByRole('button', { name: '10', exact: true }).click()
  await page.getByRole('button', { name: 'Treinar' }).click()
  await expect(page.getByRole('button', { name: 'Range' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '‹ Voltar' })).toHaveCount(0)
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('.barra b')).toHaveText(`${i}/10`)
    await page.waitForTimeout(300)
    await acoes(page).first().click()
  }
  await expect(page.getByRole('heading', { name: /Fim da sessão: 10 mãos/ })).toBeVisible()
})

test('a tela inicial volta com a última configuração', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Open do BTN/ }).uncheck()
  await page.getByRole('button', { name: 'Difícil' }).click()
  await page.getByRole('button', { name: 'N = 3' }).click()
  await page.getByRole('button', { name: '50' }).click()
  await manual(page)
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /Open do BTN/ })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: /Open do SB/ })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Difícil' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'N = 3' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '50' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('checkbox', { name: /Avançar sozinho/ })).not.toBeChecked()
})

test('sem nenhum spot marcado, o app avisa e não começa', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Limpar' }).click()
  await expect(page.getByRole('button', { name: 'Treinar' })).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('pelo menos um spot')
})

test('voltar do navegador no meio do treino não perde a sessão', async ({ page }) => {
  await page.goto('/?seed=1')
  await manual(page)
  await page.getByRole('button', { name: 'Treinar' }).click()
  await responder(page)
  await page.goBack()
  await page.getByText('Continuar').click()
  await expect(resposta(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
})

test('em tela baixa (360x560), os botões continuam visíveis antes e depois de responder', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 })
  await page.goto('/?seed=42')
  await manual(page)
  await page.getByRole('button', { name: 'Treinar' }).click()
  await expect(acoes(page).first()).toBeInViewport({ ratio: 1 })
  await responder(page)
  await expect(page.getByRole('button', { name: 'Próxima' })).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: 'test-results/tela-baixa.png' })
})

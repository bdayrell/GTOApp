import { expect, type Page } from '@playwright/test'
import { arrastarCartas, comPreferencias, iniciar, naMao, semSobraNaLargura, sessoesSalvas, test } from './apoio.ts'

const TELAS = [
  { width: 360, height: 560 },
  { width: 390, height: 800 },
  { width: 412, height: 760 },
]
const BTN = 'btn-rfi-2.5x-100bb'
const fichas = (page: Page) => page.getByRole('checkbox')
const titulo = (page: Page) => page.getByRole('heading', { level: 1 })
const opcao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })

test('primeira vez: um toque em Iniciar e a primeira mão está na mesa', async ({ page }) => {
  await page.goto('/#/livre')
  await iniciar(page)
  await expect(page.locator('.carta')).toHaveCount(2)
})

test('pela rede de casa (http, sem as funções que exigem https) Iniciar também funciona', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'randomUUID', { value: undefined }))
  await page.goto('/#/livre')
  await iniciar(page)
  await expect(page.locator('.carta')).toHaveCount(2)
})

for (const tela of TELAS) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('tudo do treino livre cabe na tela, nada se cobre e tudo dá para tocar', async ({ page }) => {
      await page.goto('/#/livre')
      await semSobraNaLargura(page)
      const menu = (await page.getByRole('navigation').boundingBox())!
      const ir = (await opcao(page, 'Iniciar').boundingBox())!
      expect(ir.height).toBeGreaterThanOrEqual(56)
      for (const nome of ['Iniciar', 'Easy', 'Medium', 'Hard', 'Insane', '10 mãos', '100 mãos', 'Até eu parar']) {
        await expect(opcao(page, nome)).toBeInViewport({ ratio: 1 })
        const c = (await opcao(page, nome).boundingBox())!
        expect(c.y + c.height).toBeLessThanOrEqual(menu.y)
        expect(c.height).toBeGreaterThanOrEqual(44)
      }
      const nome = (await titulo(page).boundingBox())!
      for (const f of await fichas(page).all()) {
        await expect(f).toBeInViewport({ ratio: 1 })
        const c = (await f.boundingBox())!
        expect(c.height).toBeGreaterThanOrEqual(48)
        expect(c.y).toBeGreaterThanOrEqual(nome.y + nome.height)
        expect(c.y + c.height).toBeLessThanOrEqual(ir.y)
      }
    })
  })
}

test('cada ficha é um spot: tocar tira ou põe, e sem nenhuma não dá para começar', async ({ page }) => {
  await page.goto('/?seed=3#/livre')
  await expect(fichas(page)).toHaveCount(3)
  await expect(titulo(page)).toHaveText('3 spots')
  for (const f of await fichas(page).all()) await f.click()
  await expect(titulo(page)).toHaveText('Escolha um spot')
  await expect(opcao(page, 'Iniciar')).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Open do SB' }).click()
  await expect(titulo(page)).toHaveText('Open do SB')
  await page.getByRole('checkbox', { name: 'Open do BTN' }).click()
  await iniciar(page)
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(page.locator('.onde')).toContainText(/Open do (BTN|SB)/)
})

test('30 mãos no Hard: o range fica no puxador, metade das mãos é de fold, e tudo fica salvo com a dificuldade', async ({ page }) => {
  test.setTimeout(90_000) // 30 mãos, cada uma com a espera do avanço automático
  await comPreferencias(page, { spots: [BTN], esperaAcerto: 500, esperaErro: 500 })
  await page.goto('/?seed=7#/livre')
  await opcao(page, 'Hard').click()
  await iniciar(page)
  await expect(page.locator('.puxador')).toBeVisible()
  for (let i = 1; i <= 30; i++) {
    await naMao(page, `${i}/30`)
    // Só arrastando: esquerda é fold.
    await arrastarCartas(page, -130, 0)
    if (i < 30) await expect(page.locator('.meio.nota')).toContainText(/Melhor ação|Ação aceita|Erro/)
  }
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(page.getByRole('group', { name: /^1\d de 30 acertos$/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fold em quase tudo' })).toBeVisible()
  const salvas = await sessoesSalvas(page)
  expect(salvas.map((s) => [s.modo, s.decisoes.length, s.total, s.n])).toEqual([['estudo', 30, 30, 2]])
  expect(salvas[0]!.decisoes.filter((d) => d.esperada === 'fold')).toHaveLength(15)
})

test('o treino livre lembra os spots, a dificuldade e as mãos; mesa vazia não é lembrada', async ({ page }) => {
  await page.goto('/#/livre')
  await opcao(page, 'Insane').click()
  await opcao(page, '50 mãos').click()
  await page.getByRole('checkbox', { name: 'Open do SB' }).click()
  await page.getByRole('checkbox', { name: 'BTN vs open do UTG' }).click()
  await page.reload()
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(opcao(page, 'Insane')).toHaveAttribute('aria-pressed', 'true')
  await expect(opcao(page, '50 mãos')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('checkbox', { name: 'Open do BTN' }).click()
  await page.reload()
  await expect(titulo(page)).toHaveText('Open do BTN')
})

test('até eu parar: segue sem fim, e encerrar mostra o resultado sem oferecer o mesmo treino de novo', async ({ page }) => {
  await comPreferencias(page, { spots: [BTN], avancar: false })
  await page.goto('/?seed=7#/livre')
  await opcao(page, 'Até eu parar').click()
  await iniciar(page)
  await naMao(page, '1')
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  await expect(page.locator('.meio.nota')).toBeVisible()
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(page.locator('.pe .principal').filter({ visible: true })).toHaveText(/Estudar os erros|Voltar/)
  await expect(page.getByRole('button', { name: 'Treinar de novo' })).toHaveCount(0)
})

test('menu: leva às quatro telas e some durante o treino', async ({ page }) => {
  await page.goto('/#/livre')
  const menu = page.getByRole('navigation')
  for (const nome of ['Evolução', 'Spots', 'Ajustes']) {
    await menu.getByRole('link', { name: nome }).click()
    await expect(page.getByRole('heading', { level: 1, name: nome === 'Evolução' ? 'Todos os spots' : nome })).toBeVisible()
    await expect(menu.getByRole('link', { name: nome })).toHaveAttribute('aria-current', 'page')
    await semSobraNaLargura(page)
  }
  await page.goto('/#/progresso')
  await expect(page.getByRole('heading', { level: 1, name: 'Todos os spots' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Evolução' })).toHaveAttribute('aria-current', 'page')
  await menu.getByRole('link', { name: 'Treinar' }).click()
  await page.getByRole('button', { name: /^Iniciar/ }).click()
  await expect(page.locator('.arena')).toBeVisible()
  await expect(menu).toHaveCount(0)
})

test('ajustes: "avançar sozinho" fica como você deixou', async ({ page }) => {
  await page.goto('/#/ajustes')
  await page.getByRole('switch', { name: /Avançar sozinho/ }).click()
  await page.reload()
  await expect(page.getByRole('switch', { name: /Avançar sozinho/ })).toHaveAttribute('aria-checked', 'false')
})

test.describe('computador (1440x840)', () => {
  test.use({ viewport: { width: 1440, height: 840 }, isMobile: false, hasTouch: false })
  test('menu no topo, e a mesa inteira cabe na tela', async ({ page }) => {
    await page.goto('/#/livre')
    expect((await page.getByRole('navigation').boundingBox())!.y).toBeLessThan(80)
    await expect(page.locator('.mesa-da-base')).toBeInViewport({ ratio: 1 })
    await expect(opcao(page, 'Até eu parar')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
    await semSobraNaLargura(page)
  })
})

test('trocar de endereço no instante em que o app aparece não deixa a tela para trás', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, olheiro) => {
      if (!document.querySelector('main')) return
      olheiro.disconnect()
      location.hash = '#/ajustes'
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('/#/spots')
  await expect(page).toHaveURL(/#\/ajustes$/)
  await expect(titulo(page)).toHaveText('Ajustes')
})

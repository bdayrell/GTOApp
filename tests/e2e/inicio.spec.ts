import { expect, type Page } from '@playwright/test'
import { arrastar, arrastarCartas, comPreferencias, contador, deslizar, iniciar, semSobraNaLargura, sessoesSalvas, test } from './apoio.ts'

const TELAS = [
  { width: 360, height: 560 },
  { width: 390, height: 800 },
  { width: 412, height: 760 },
]
const paginaAtual = (page: Page) => page.locator('.ponto[aria-current="true"]').getAttribute('aria-label')
const paisagem = (page: Page) => page.locator('.cena canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL())
const chave = (page: Page) =>
  page.locator('.modos').evaluate((e) => Number(getComputedStyle(e).getPropertyValue('--p')))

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

test('o botão principal diz só "Iniciar"', async ({ page }) => {
  await page.goto('/#/livre')
  await expect(page.locator('.lancar .principal')).toHaveText('Iniciar')
})

for (const tela of TELAS) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('tudo do treino livre cabe na tela, com o menu à vista', async ({ page }) => {
      await page.goto('/#/livre')
      await semSobraNaLargura(page)
      for (const nome of ['Iniciar', 'Estudo', 'Desafio', /^Dificuldade/, /^Mãos/, 'Escolher spots']) {
        await expect(page.getByRole('button', { name: nome })).toBeInViewport({ ratio: 1 })
      }
      const menu = (await page.getByRole('navigation').boundingBox())!
      const ajuste = (await page.getByRole('button', { name: /^Mãos/ }).boundingBox())!
      expect(ajuste.y + ajuste.height).toBeLessThanOrEqual(menu.y)
      const botao = (await page.getByRole('button', { name: 'Iniciar' }).boundingBox())!
      expect(botao.height).toBeGreaterThanOrEqual(48)
      expect(botao.y).toBeGreaterThan(tela.height * 0.45)
    })

    test('deslizar para o lado troca o spot e a serra; rolar para baixo não troca', async ({ page }) => {
      await page.goto('/#/livre')
      expect(await paginaAtual(page)).toBe('Todos os spots')
      const antes = await paisagem(page)
      await deslizar(page, tela.width * 0.8, 130, -tela.width * 0.6, 0)
      await expect.poll(() => paginaAtual(page)).not.toBe('Todos os spots')
      const spot = await paginaAtual(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(spot!)
      expect(await paisagem(page)).not.toBe(antes)

      for (const [dx, dy] of [[0, -200], [0, 200], [-40, -220], [40, 220]] as const) {
        await deslizar(page, tela.width / 2, 200, dx, dy)
        await page.waitForTimeout(250)
        expect(await paginaAtual(page)).toBe(spot)
      }
      const sobra = await page.locator('.carrossel').evaluate((c) => c.scrollLeft % c.clientWidth)
      expect(sobra).toBeLessThan(1)
    })

    test('arrastar a chave leva a paisagem do entardecer à noite, e o treino livre continua no mesmo spot', async ({ page }) => {
      await page.goto('/#/livre')
      const dia = await paisagem(page)
      const caixa = (await page.locator('.modos').boundingBox())!
      const dedo = { x: caixa.x + caixa.width * 0.25, y: caixa.y + caixa.height / 2 }
      const solta = await arrastar(page, dedo, caixa.width * 0.25, 0, { soltar: false })
      // No meio do caminho, com o dedo ainda na tela, o céu já está mudando.
      const meio = await chave(page)
      expect(meio).toBeGreaterThan(0.2)
      expect(meio).toBeLessThan(0.8)
      await solta()
      await expect(page.getByRole('button', { name: 'Desafio' })).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(() => chave(page)).toBe(1)
      expect(await paisagem(page)).not.toBe(dia)
      expect(await paginaAtual(page)).toBe('Todos os spots')

      // Um empurrãozinho não troca: volta para onde estava.
      await arrastar(page, { x: caixa.x + caixa.width * 0.75, y: dedo.y }, -caixa.width * 0.1, 0)
      await expect.poll(() => chave(page)).toBe(1)
      await expect(page.getByRole('button', { name: 'Desafio' })).toHaveAttribute('aria-pressed', 'true')
      // Um toque também troca.
      await page.getByRole('button', { name: 'Estudo' }).tap()
      await expect.poll(() => chave(page)).toBe(0)
    })
  })
}

test('tela muito baixa: o treino livre rola para baixo e o spot continua o mesmo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 380 })
  await page.goto('/#/livre')
  await deslizar(page, 180, 150, 0, -120)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20)
  expect(await paginaAtual(page)).toBe('Todos os spots')
})

test('desafio Hard de 30 mãos: com certo ou errado e volta, sem range, e fica salvo como desafio', async ({ page }) => {
  test.setTimeout(90_000) // 30 mãos, cada uma com a espera do avanço automático
  await comPreferencias(page, { spots: ['btn-rfi-2.5x-100bb'] })
  await page.goto('/?seed=7#/livre')
  await page.getByRole('button', { name: 'Desafio' }).click()
  await expect(page.locator('.ajuste')).toHaveText(['DificuldadeHard', 'Mãos30'])
  await iniciar(page)
  for (let i = 1; i <= 30; i++) {
    await expect(contador(page)).toHaveText(`${i}/30`)
    await expect(page.locator('.sinal, .nota')).toHaveCount(0)
    // Só arrastando: esquerda é fold.
    await arrastarCartas(page, -130, 0)
    if (i < 30) await expect(page.locator('.meio.nota')).toContainText(/Melhor ação|Ação aceita|Erro/)
    // Certo ou errado, e só: nem range, nem linha da mão, nem frequência.
    await expect(page.locator('.vizinhas, .puxador, .painel-range')).toHaveCount(0)
    expect(await page.locator('.botoes').textContent()).not.toContain('%')
  }
  await expect(page.getByRole('heading', { name: 'Desafio Hard: Open do BTN' })).toBeVisible()
  await expect(page.getByRole('group', { name: /^1\d de 30 acertos$/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fold em quase tudo' })).toBeVisible()
  const salvas = await sessoesSalvas(page)
  expect(salvas.map((s) => [s.modo, s.decisoes.length, s.total, s.n])).toEqual([['desafio', 30, 30, 2]])
  // Metade das mãos é de fold.
  expect(salvas[0]!.decisoes.filter((d) => d.esperada === 'fold')).toHaveLength(15)
})

test('estudo Easy fica salvo como estudo, não como desafio', async ({ page }) => {
  await page.goto('/?seed=7#/livre')
  await iniciar(page)
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  await expect(page.locator('.meio')).toContainText(/Melhor ação|Erro/)
  expect((await sessoesSalvas(page)).map((s) => s.modo)).toEqual(['estudo'])
})

test('o treino livre lembra modo, spot, dificuldade e mãos', async ({ page }) => {
  await page.goto('/#/livre')
  await page.getByRole('button', { name: /^Dificuldade/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Medium' }).click()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: /^Mãos/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: '50', exact: true }).click()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: 'Open do BTN', exact: true }).click()
  await expect.poll(() => paginaAtual(page)).toBe('Open do BTN')
  await page.waitForTimeout(400)
  await page.reload()
  expect(await paginaAtual(page)).toBe('Open do BTN')
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: /^Dificuldade/ })).toContainText('Medium')
  await expect(page.getByRole('button', { name: /^Mãos/ })).toContainText('50')
  await page.getByRole('button', { name: 'Desafio' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Desafio' })).toHaveAttribute('aria-pressed', 'true')
  expect(await chave(page)).toBe(1)
})

test('escolher 2 spots cria a página deles; sem nenhum marcado não dá para usar', async ({ page }) => {
  await page.goto('/?seed=3#/livre')
  await page.getByRole('button', { name: 'Escolher spots' }).click()
  const spots = page.getByRole('checkbox')
  await expect(spots).toHaveCount(3)
  for (const s of await spots.all()) await s.click()
  await expect(page.getByRole('button', { name: 'Marque um spot' })).toBeDisabled()
  await page.getByRole('checkbox', { name: /Open do BTN/ }).click()
  await page.getByRole('checkbox', { name: /Open do SB/ }).click()
  await page.getByRole('button', { name: 'Usar 2 spots' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.ponto')).toHaveCount(5)
  await iniciar(page)
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(page.locator('.onde')).toContainText(/Open do (BTN|SB)/)
})

test('desafio com a sua dificuldade e o seu número de mãos, sem mexer nas do estudo', async ({ page }) => {
  await comPreferencias(page, { modo: 'desafio', spots: ['btn-rfi-2.5x-100bb'] })
  await page.goto('/?seed=7#/livre')
  await page.getByRole('button', { name: /^Dificuldade/ }).click()
  // Quatro posições: a última é Insane.
  const barra = page.getByRole('slider', { name: 'Dificuldade' })
  await barra.fill('3')
  await expect(barra).toHaveAttribute('aria-valuetext', 'Insane')
  await page.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: /^Mãos/ }).click()
  await page.getByRole('slider', { name: 'Quantas mãos' }).fill('0')
  await expect(page.locator('.numero')).toContainText('20')
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.locator('.ajuste')).toHaveText(['DificuldadeInsane', 'Mãos20'])
  await page.getByRole('button', { name: 'Estudo' }).click()
  await expect(page.locator('.ajuste')).toHaveText(['DificuldadeEasy', 'Mãos25'])
  await page.getByRole('button', { name: 'Desafio' }).click()
  await iniciar(page)
  await expect(contador(page)).toHaveText('1/20')
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  await expect.poll(async () => (await sessoesSalvas(page)).map((s) => [s.modo, s.total, s.n])).toEqual([['desafio', 20, 1]])
})

test('as folhas fecham no fundo escuro, no X e no Esc', async ({ page }) => {
  await page.goto('/#/livre')
  const fechos = [
    () => page.mouse.click(180, 30),
    () => page.getByRole('button', { name: 'Fechar' }).click(),
    () => page.keyboard.press('Escape'),
  ]
  for (const fechar of fechos) {
    await page.getByRole('button', { name: /^Mãos/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await fechar()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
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
  test('menu no topo, setas trocam o spot e nada passa da tela', async ({ page }) => {
    await page.goto('/#/livre')
    expect((await page.getByRole('navigation').boundingBox())!.y).toBeLessThan(80)
    await expect(page.getByRole('button', { name: 'Spot anterior' })).toBeDisabled()
    await page.getByRole('button', { name: 'Próximo spot' }).click()
    await expect.poll(() => paginaAtual(page)).not.toBe('Todos os spots')
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
    await semSobraNaLargura(page)
  })
})

import { expect, test, type Page } from '@playwright/test'
import { arrastar, arrastarCartas, centro, comPreferencias, iniciar, semSobraNaLargura, sessoesSalvas } from './apoio.ts'

const BB = 'bb-vs-utg-2.5x-100bb'
const BTN = 'btn-rfi-2.5x-100bb'
const TELAS = [
  { width: 360, height: 560 },
  { width: 390, height: 800 },
  { width: 412, height: 760 },
]

const acoes = (page: Page) => page.locator('.botoes .acao')
const nota = (page: Page) => page.locator('.meio.nota')
const onde = (page: Page) => page.locator('.onde')
const aba = (page: Page) => page.getByRole('button', { name: 'Range' })
const abertura = (page: Page) => page.locator('.arena').evaluate((e) => Number(getComputedStyle(e).getPropertyValue('--p')))
const quantas = async (page: Page) => (await sessoesSalvas(page)).flatMap((s) => s.decisoes).length

async function responder(page: Page, qual: 'first' | 'last' = 'first') {
  await page.waitForTimeout(300)
  await acoes(page)[qual]().click()
  await expect(nota(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.waitForTimeout(300)
}

/** Um ponto da mesa longe das cartas, da aba e da borda da tela. */
async function pontoDaMesa(page: Page) {
  const m = (await page.locator('.arena').boundingBox())!
  return { x: m.x + m.width * 0.6, y: m.y + m.height * 0.3 }
}
const puxarRange = async (page: Page, parte: number, opcoes?: { soltar: boolean }) =>
  arrastar(page, await pontoDaMesa(page), -(await page.locator('.gaveta').evaluate((e) => e.clientWidth)) * parte, 0, opcoes)

for (const tela of TELAS) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('nada cortado e nada muda de lugar depois da resposta', async ({ page }) => {
      await comPreferencias(page, { spots: [BB], avancar: false })
      await page.goto('/?seed=42')
      await iniciar(page)
      const pecas = ['.placa', '.trilha', '.arena', '.cartas', '.faixa', '.botoes', '.aba']
      const lugares = () => Promise.all(pecas.map((p) => page.locator(p).boundingBox()))
      const antes = await lugares()
      for (const c of antes) {
        expect(c!.y).toBeGreaterThanOrEqual(0)
        expect(c!.y + c!.height).toBeLessThanOrEqual(tela.height)
        expect(c!.x + c!.width).toBeLessThanOrEqual(tela.width)
      }
      for (const b of await acoes(page).all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48)
      // A barra de cima só tem fechar.
      await expect(page.locator('.placa button')).toHaveCount(1)
      await expect(onde(page)).toContainText('Estudo, mão 1 de 25')
      await responder(page)
      expect(await lugares()).toEqual(antes)
      await expect(page.locator('.vizinhas span')).toHaveCount(7)
      await expect(page.locator('.vizinhas .eu')).toHaveCount(1)
      for (const b of await acoes(page).all()) await expect(b.locator('.sinal')).toHaveText(/(✓✓|✓|✗) \d+%/)
      await expect(page.getByRole('button', { name: 'Próxima' })).toBeInViewport({ ratio: 1 })
      await semSobraNaLargura(page)
      await page.screenshot({ path: `test-results/treino-${tela.width}.png` })
    })

    test('nas cartas: arrasto curto cancela, longo responde, e o range não se mexe', async ({ page }) => {
      await comPreferencias(page, { spots: [BB], avancar: false })
      await page.goto('/?seed=42')
      await iniciar(page)
      for (const [dx, dy] of [[-100, 0], [100, 0], [0, -100], [0, 60]] as const) {
        await arrastarCartas(page, dx, dy)
        await page.waitForTimeout(250)
        await expect(nota(page)).toHaveCount(0)
      }
      // Ir longe e voltar antes de soltar também cancela.
      const ate = [[-130, 0, 'fold'], [130, 0, 'call'], [0, -130, 'raise']] as const
      for (const [i, [dx, dy, acao]] of ate.entries()) {
        const soltar = await arrastarCartas(page, dx, dy, { soltar: false })
        await expect(page.locator('.destino')).toHaveClass(/pronto/)
        expect(await abertura(page)).toBe(0)
        await soltar()
        await expect(nota(page)).toBeVisible()
        expect((await sessoesSalvas(page))[0]!.decisoes[i]!.acao).toBe(acao)
        await page.waitForTimeout(300)
        await page.getByRole('button', { name: 'Próxima' }).click()
      }
      expect(await page.evaluate(() => String(getSelection()))).toBe('')
      expect(new URL(page.url()).hash).toBe('#/treino')
    })

    test('na mesa: puxar abre o range sem responder; puxar pouco volta; empurrar guarda', async ({ page }) => {
      await comPreferencias(page, { spots: [BB], avancar: false })
      await page.goto('/?seed=42')
      await iniciar(page)
      await puxarRange(page, 0.2)
      await expect.poll(() => abertura(page)).toBe(0)
      const soltar = await puxarRange(page, 0.5, { soltar: false })
      // O range acompanha o dedo.
      expect(await abertura(page)).toBeGreaterThan(0.4)
      expect(await abertura(page)).toBeLessThan(0.6)
      await soltar()
      await expect.poll(() => abertura(page)).toBe(1)
      await expect(aba(page)).toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator('.gaveta .celula')).toHaveCount(169)
      await expect(page.locator('.faixa')).toContainText(/Sua mão: \w+/)
      // Antes de responder, a sua mão não ganha destaque.
      await expect(page.locator('.celula.destaque')).toHaveCount(0)
      const grade = (await page.locator('.gaveta .grade').boundingBox())!
      expect(grade.width % 13).toBeCloseTo(0, 3)
      expect(grade.x).toBeGreaterThanOrEqual(0)
      expect(grade.x + grade.width).toBeLessThanOrEqual(tela.width)
      expect(grade.y + grade.height).toBeLessThanOrEqual((await page.locator('.faixa').boundingBox())!.y)
      await page.screenshot({ path: `test-results/range-${tela.width}.png` })
      await arrastar(page, { x: grade.x + 40, y: grade.y + 60 }, grade.width * 0.7, 0)
      await expect.poll(() => abertura(page)).toBe(0)
      expect(await quantas(page)).toBe(0)
      expect(new URL(page.url()).hash).toBe('#/treino')
    })
  })
}

test('open do BTN: arrastar para a direita não responde, porque não existe call', async ({ page }) => {
  await comPreferencias(page, { spots: [BTN], avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await expect(page.locator('.faixa')).toContainText('← fold, ↑ open')
  await arrastarCartas(page, 140, 0)
  await page.waitForTimeout(300)
  expect(await quantas(page)).toBe(0)
  await arrastarCartas(page, 0, -130)
  await expect.poll(() => quantas(page)).toBe(1)
})

test('com arrastar desligado em Ajustes, as cartas não respondem e os botões continuam', async ({ page }) => {
  await page.goto('/#/ajustes')
  await page.getByRole('switch', { name: /Arrastar as cartas/ }).click()
  await page.getByRole('link', { name: 'Treinar' }).click()
  await iniciar(page)
  await expect(page.locator('.faixa')).toContainText('Qual é a sua ação?')
  await arrastarCartas(page, 0, -120)
  await page.waitForTimeout(300)
  expect(await quantas(page)).toBe(0)
  await responder(page)
})

test('range aberto: dá para responder, segura o avanço, destaca a mão e se guarda na próxima', async ({ page }) => {
  await comPreferencias(page, { spots: [BB] })
  await page.goto('/?seed=42')
  await iniciar(page)
  await aba(page).tap()
  await expect.poll(() => abertura(page)).toBe(1)
  await responder(page)
  await expect(page.locator('.celula.destaque')).toHaveCount(1)
  await page.waitForTimeout(3300)
  await expect(onde(page)).toContainText('mão 1 de')
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(onde(page)).toContainText('mão 2 de')
  // Já nasce guardado: a mão nova não aparece nem por um instante com o range à vista.
  expect(await abertura(page)).toBe(0)
  await expect(page.locator('.celula.destaque')).toHaveCount(0)
})

test('o range se guarda tocando na aba, na mesa desfocada ou com Esc', async ({ page }) => {
  await comPreferencias(page, { spots: [BB], avancar: false })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/?seed=42')
  await iniciar(page)
  const mesa = (await page.locator('.arena').boundingBox())!
  const fechos = [
    () => aba(page).tap(),
    () => page.touchscreen.tap(30, mesa.y + mesa.height - 60),
    () => page.keyboard.press('Escape'),
  ]
  for (const fechar of fechos) {
    await aba(page).tap()
    await expect.poll(() => abertura(page)).toBe(1)
    await fechar()
    await expect.poll(() => abertura(page)).toBe(0)
  }
  expect(await quantas(page)).toBe(0)
})

for (const densidade of [2, 2.625]) {
  test.describe(`tela de densidade ${densidade}`, () => {
    test.use({ deviceScaleFactor: densidade, viewport: { width: 412, height: 760 } })
    test('nenhuma linha entre as mãos do range, nem clara nem escura', async ({ page }) => {
      await comPreferencias(page, { spots: [BB] })
      await page.goto('/?seed=42')
      await iniciar(page)
      await aba(page).tap()
      await expect.poll(() => abertura(page)).toBe(1)
      const caixa = async (mao: string) => (await page.locator(`.gaveta [data-mao="${mao}"]`).boundingBox())!
      const [k2, d32, k9] = [await caixa('K2o'), await caixa('32o'), await caixa('K9o')]
      const foto = (await page.screenshot()).toString('base64')
      // Uma reta por cima de várias mãos de fold, sem passar pelos nomes: tem de ser uma cor só.
      const cores = await page.evaluate(
        async ({ foto, retas, z }) => {
          const img = new Image()
          img.src = `data:image/png;base64,${foto}`
          await img.decode()
          const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
          const g = c.getContext('2d')!
          g.drawImage(img, 0, 0)
          return retas.map(([x, y, l, a]) => {
            const d = g.getImageData(Math.round(x! * z), Math.round(y! * z), Math.max(1, Math.round(l! * z)), Math.max(1, Math.round(a! * z))).data
            const vistas = new Set<string>()
            for (let i = 0; i < d.length; i += 4) vistas.add(`${d[i]},${d[i + 1]},${d[i + 2]}`)
            return [...vistas]
          })
        },
        {
          foto,
          z: densidade,
          retas: [
            [k2.x + 2, k2.y + 3, d32.x + d32.width - k2.x - 4, 0],
            [k9.x + 2, k9.y + 3, 0, k2.y + k2.height - k9.y - 6],
          ],
        },
      )
      expect(cores).toEqual([['58,80,89'], ['58,80,89']])
    })
  })
}

test('avançar sozinho: a próxima mão vem sem tocar em nada; abrir o range segura até você tocar em Próxima', async ({ page }) => {
  await comPreferencias(page, { total: 0 })
  await page.goto('/?seed=42')
  await iniciar(page)
  let viuAcerto = false
  let viuErro = false
  for (let i = 1; i <= 30 && !(viuAcerto && viuErro); i++) {
    await expect(onde(page)).toContainText(new RegExp(`mão ${i}$`), { timeout: 5000 })
    await responder(page)
    const errou = (await nota(page).textContent())!.includes('Erro')
    if (errou && !viuErro) {
      viuErro = true
      await aba(page).click()
      await page.waitForTimeout(2000)
      await expect(onde(page)).toContainText(new RegExp(`mão ${i}$`))
      await page.getByRole('button', { name: 'Próxima' }).click()
    } else if (!errou) viuAcerto = true
  }
  expect([viuAcerto, viuErro]).toEqual([true, true])
})

test('Anterior revê a mão com a nota, sem deixar responder de novo', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await expect(page.getByRole('button', { name: 'Anterior' })).toHaveCount(0)
  await responder(page)
  const primeira = await page.locator('.carta').allTextContents()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await page.getByRole('button', { name: 'Anterior' }).click()
  await expect(onde(page)).toContainText('Revendo a mão 1')
  expect(await page.locator('.carta').allTextContents()).toEqual(primeira)
  for (const botao of await acoes(page).all()) await expect(botao).toBeDisabled()
  await arrastarCartas(page, -130, 0)
  await page.keyboard.press('ArrowLeft')
  expect(await quantas(page)).toBe(1)
  await expect(nota(page)).toBeVisible()
  await page.waitForTimeout(300) // a proteção contra toque duplo ignora toques em 250 ms
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(onde(page)).toContainText('mão 2 de 25')
  await expect(acoes(page).first()).toBeEnabled()
})

test('na mesa: puxar para a direita volta uma mão, sem responder e sem abrir o range', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42')
  await iniciar(page)
  await puxarRange(page, -0.6)
  await expect(onde(page)).toContainText('mão 1 de 25')
  await responder(page)
  await page.getByRole('button', { name: 'Próxima' }).click()
  await arrastar(page, await pontoDaMesa(page).then((p) => ({ ...p, x: 40 })), 220, 0)
  await expect(onde(page)).toContainText('Revendo a mão 1')
  expect(await abertura(page)).toBe(0)
  expect(await quantas(page)).toBe(1)
})

test('voltar do navegador no meio do treino não perde a sessão', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=1')
  await iniciar(page)
  await responder(page)
  await page.goBack()
  await page.getByRole('link', { name: 'Continuar' }).click()
  await expect(nota(page)).toBeVisible()
})

test('fim do estudo: a última mão leva ao resultado', async ({ page }) => {
  await comPreferencias(page, { avancar: false, total: 2 })
  await page.goto('/?seed=42')
  await iniciar(page)
  await responder(page)
  await page.getByRole('button', { name: 'Próxima' }).click()
  await responder(page)
  await page.getByRole('button', { name: 'Ver resultado' }).click()
  await expect(page.getByRole('heading', { name: 'Fim do estudo' })).toBeVisible()
  await expect(page.locator('.acerto')).toContainText('/2')
})

test.describe('computador (1440x840)', () => {
  test.use({ viewport: { width: 1440, height: 840 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  test('teclado: ← fold, → call, ↑ 3bet, espaço para a próxima, R abre e guarda o range', async ({ page }) => {
    await comPreferencias(page, { spots: [BB], avancar: false })
    await page.goto('/?seed=42')
    await iniciar(page)
    await page.keyboard.press('r')
    await expect.poll(() => abertura(page)).toBe(1)
    await page.keyboard.press('r')
    await expect.poll(() => abertura(page)).toBe(0)
    for (const tecla of ['ArrowLeft', 'ArrowRight', 'ArrowUp']) {
      await page.waitForTimeout(300)
      await page.keyboard.press(tecla)
      await expect(nota(page)).toBeVisible()
      await page.waitForTimeout(300)
      await page.keyboard.press('Space')
      await expect(nota(page)).toHaveCount(0)
    }
    expect((await sessoesSalvas(page))[0]!.decisoes.map((d) => d.acao)).toEqual(['fold', 'call', 'raise'])
  })

  test('mouse: arrastar as cartas responde, com o range aberto também', async ({ page }) => {
    await comPreferencias(page, { spots: [BB], avancar: false })
    await page.goto('/?seed=42')
    await iniciar(page)
    await aba(page).click()
    await expect.poll(() => abertura(page)).toBe(1)
    const c = await centro(page, '.cartas')
    await page.mouse.move(c.x, c.y)
    await page.mouse.down()
    await page.mouse.move(c.x - 130, c.y, { steps: 5 })
    await page.mouse.up()
    await expect(nota(page)).toBeVisible()
    expect(await abertura(page)).toBe(1)
    expect((await sessoesSalvas(page))[0]!.decisoes[0]!.acao).toBe('fold')
  })
})

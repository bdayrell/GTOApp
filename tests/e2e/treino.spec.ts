import { expect, type Page } from '@playwright/test'
import { arrastar, arrastarCartas, centro, comPreferencias, naMao, iniciar, semSobraNaLargura, sessoesSalvas, test } from './apoio.ts'

const VS_UTG = 'btn-vs-utg-2.5x-100bb'
const BTN = 'btn-rfi-2.5x-100bb'
const TELAS = [
  { width: 360, height: 560 },
  { width: 390, height: 800 },
  { width: 412, height: 760 },
]

const acoes = (page: Page) => page.locator('.botoes .acao')
const nota = (page: Page) => page.locator('.meio.nota')
const onde = (page: Page) => page.locator('.onde')
const range = (page: Page) => page.locator('.puxador')
const seguir = (page: Page) => page.locator('.seguir')
const principal = (page: Page) => page.locator('.comandos .principal')
const fita = (page: Page) => page.locator('.filme button')
const hash = (page: Page) => new URL(page.url()).hash
const abertura = (page: Page) => page.locator('.arena').evaluate((e) => Number(getComputedStyle(e).getPropertyValue('--p')))
const quantas = async (page: Page) => (await sessoesSalvas(page)).flatMap((s) => s.decisoes).length

async function responder(page: Page, qual: 'first' | 'last' = 'first') {
  await page.waitForTimeout(300)
  await acoes(page)[qual]().click()
  await expect(nota(page)).toContainText(/Melhor ação|Ação aceita|Erro/)
  await page.waitForTimeout(300)
}

/** Puxa a mesa para o lado, longe das cartas e das bordas da tela, onde o Android tem o gesto de voltar. */
async function puxarMesa(page: Page, parte: number) {
  const m = (await page.locator('.arena').boundingBox())!
  const x = m.x + m.width * (parte > 0 ? 0.3 : 0.7)
  await arrastar(page, { x, y: m.y + m.height * 0.3 }, m.width * parte, 0)
}
/** Responde, vê a nota e passa para a próxima. */
async function jogar(page: Page, maos: number) {
  for (let i = 0; i < maos; i++) {
    await responder(page)
    await seguir(page).click()
  }
}

for (const tela of TELAS) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('nada cortado e nada muda de lugar depois da resposta', async ({ page }) => {
      await comPreferencias(page, { spots: [VS_UTG], avancar: false })
      await page.goto('/?seed=42#/livre')
      await iniciar(page)
      const pecas = ['.placa', '.trilha', '.arena', '.mesa', '.botoes']
      const lugares = () => Promise.all(pecas.map((p) => page.locator(p).boundingBox()))
      const antes = await lugares()
      for (const c of antes) {
        expect(c!.y).toBeGreaterThanOrEqual(0)
        expect(c!.y + c!.height).toBeLessThanOrEqual(tela.height)
        expect(c!.x + c!.width).toBeLessThanOrEqual(tela.width)
      }
      for (const b of await acoes(page).all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48)
      // No alto, só fechar, a trilha e a pausa: o nome do spot fica para a pausa.
      await expect(page.locator('.placa')).toHaveText('')
      await responder(page, 'last')
      expect(await lugares()).toEqual(antes)
      for (const b of await acoes(page).all()) await expect(b.locator('.sinal')).toHaveText(/(✓✓|✓|✗) \d+%/)
      for (const b of [seguir(page), range(page), page.getByRole('button', { name: 'Pausar' })]) await expect(b).toBeInViewport({ ratio: 1 })
      await semSobraNaLargura(page)
      await page.screenshot({ path: `test-results/treino-${tela.width}.png` })
    })

    test('nas cartas: arrasto curto cancela, longo responde, e o range não se mexe', async ({ page }) => {
      await comPreferencias(page, { spots: [VS_UTG], avancar: false })
      await page.goto('/?seed=42#/livre')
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
        await seguir(page).click()
      }
      expect(await page.evaluate(() => String(getSelection()))).toBe('')
      expect(hash(page)).toBe('#/treino/jogo')
    })

    test('range: o botão abre a grade inteira na tela, sem cobrir as cartas nem o botão, e a mão só ganha destaque depois da resposta', async ({ page }) => {
      await comPreferencias(page, { spots: [VS_UTG], avancar: false })
      await page.goto('/?seed=42#/livre')
      await iniciar(page)
      await range(page).tap()
      await expect.poll(() => abertura(page)).toBe(1)
      await expect(range(page)).toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator('.painel-range .celula')).toHaveCount(169)
      await expect(page.locator('.celula.destaque')).toHaveCount(0)
      const grade = (await page.locator('.painel-range .grade').boundingBox())!
      expect(grade.width % 13).toBeCloseTo(0, 3)
      expect(grade.x).toBeGreaterThanOrEqual(0)
      expect(grade.x + grade.width).toBeLessThanOrEqual(tela.width)
      expect(grade.y).toBeGreaterThanOrEqual((await page.locator('.placa').boundingBox())!.y)
      expect(grade.y + grade.height).toBeLessThanOrEqual((await range(page).boundingBox())!.y)
      expect(grade.y + grade.height).toBeLessThanOrEqual((await page.locator('.cartas').boundingBox())!.y + 12)
      await page.screenshot({ path: `test-results/range-${tela.width}.png` })
      await range(page).tap()
      await expect.poll(() => abertura(page)).toBe(0)
      expect(await quantas(page)).toBe(0)
      expect(hash(page)).toBe('#/treino/jogo')
    })

    test('pausa: a fita, a mesa e o botão de volta cabem na tela', async ({ page }) => {
      await comPreferencias(page, { spots: [VS_UTG], avancar: false })
      await page.goto('/?seed=42#/livre')
      await iniciar(page)
      await jogar(page, 3)
      await page.getByRole('button', { name: /Rever as mãos/ }).click()
      await expect(onde(page)).toContainText('Mão 3 de 30')
      await expect(fita(page)).toHaveCount(4)
      for (const p of ['.placa', '.filme', '.arena', '.comandos .principal', '.botoes']) await expect(page.locator(p)).toBeInViewport({ ratio: 1 })
      expect((await fita(page).first().boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await semSobraNaLargura(page)
      await page.screenshot({ path: `test-results/pausa-${tela.width}.png` })
    })
  })
}

test('fold: as cartas seguem para a esquerda e não voltam, com o gesto e com o botão; call e raise ficam com você', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG], avancar: false })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  /** Onde a mão está, em relação ao centro da mesa, a cada quadro por meio segundo. */
  const caminho = () =>
    page.evaluate(async () => {
      const passos: number[] = []
      for (const fim = performance.now() + 500; performance.now() < fim; ) {
        const c = document.querySelector('.leva')!.getBoundingClientRect()
        passos.push(c.x + c.width / 2 - innerWidth / 2)
        await new Promise(requestAnimationFrame)
      }
      return passos
    })
  const some = () => page.locator('.leva').evaluate((e) => getComputedStyle(e).opacity)
  const semVoltar = (xs: number[]) => xs.every((x, i) => i === 0 || x <= xs[i - 1]! + 1)

  const soltar = await arrastarCartas(page, -130, 0, { soltar: false })
  const andando = caminho()
  await soltar()
  const xs = await andando
  expect(semVoltar(xs)).toBe(true)
  expect(xs.at(-1)!).toBeLessThan(-150)
  expect(await some()).toBe('0')
  await expect(page.locator('.foldadas b')).toHaveCount(2)
  await seguir(page).click()

  await page.waitForTimeout(500)
  const peloBotao = caminho()
  await acoes(page).first().click()
  const ys = await peloBotao
  expect(semVoltar(ys)).toBe(true)
  expect(ys.at(-1)!).toBeLessThan(-150)
  await seguir(page).click()

  for (const [i, ficha] of [[1, '2.5bb'], [2, '8.5bb']] as const) {
    await page.waitForTimeout(300)
    await acoes(page).nth(i).click()
    await page.waitForTimeout(400)
    expect(await some()).toBe('1')
    await expect(page.locator('.ficha.posta')).toHaveText(ficha)
    await seguir(page).click()
  }
})

test('raise e call: as cartas ficam paradas e quem segue o dedo são as fichas, cinco no raise e uma no call; soltar antes as recolhe', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG], avancar: false })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const fichas = page.locator('.jogadas > span')
  const aVista = () => fichas.evaluateAll((fs) => fs.filter((f) => getComputedStyle(f).opacity === '1' && getComputedStyle(f).display !== 'none').length)
  await page.waitForTimeout(500)
  const cartas = await page.locator('.leva').boundingBox()
  for (const [dx, dy, quantas] of [[0, -100, 5], [100, 0, 1]] as const) {
    const soltar = await arrastarCartas(page, dx, dy, { soltar: false })
    await expect.poll(aVista).toBe(quantas)
    expect(await page.locator('.leva').boundingBox()).toEqual(cartas)
    await soltar()
    await expect.poll(aVista).toBe(0)
  }
  await expect(nota(page)).toHaveCount(0)

  for (const [dx, dy, quantas] of [[0, -130, 5], [130, 0, 1]] as const) {
    await arrastarCartas(page, dx, dy)
    await expect(nota(page)).toBeVisible()
    await page.waitForTimeout(800)
    expect(await aVista()).toBe(quantas)
    // Caem no feltro, entre a nota e o seu lugar.
    const ficha = (await fichas.first().boundingBox())!
    const [acima, abaixo] = [(await page.locator('.meio').boundingBox())!, (await page.locator('.lugar-0').boundingBox())!]
    expect(ficha.y).toBeGreaterThan(acima.y + acima.height / 2)
    expect(ficha.y + ficha.height).toBeLessThan(abaixo.y)
    await seguir(page).click()
    await page.waitForTimeout(500)
  }
})

test('puxador do range: arrastar traz a grade junto com o dedo; soltar no começo guarda, e puxar de volta fecha', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG], avancar: false })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const de = async () => {
    const c = (await range(page).boundingBox())!
    return { x: c.x + 40, y: c.y + c.height / 2 }
  }
  await arrastar(page, await de(), 40, 0)
  await expect.poll(() => abertura(page)).toBe(0)
  await expect(range(page)).toHaveAttribute('aria-expanded', 'false')

  const soltar = await arrastar(page, await de(), 100, 0, { soltar: false })
  const meio = await abertura(page)
  expect(meio).toBeGreaterThan(0.3)
  expect(meio).toBeLessThan(0.7)
  await soltar()
  await expect.poll(() => abertura(page)).toBe(1)
  await expect(range(page)).toHaveAttribute('aria-expanded', 'true')
  const { y } = await de()
  await arrastar(page, { x: 78, y }, -76, 0)
  await expect.poll(() => abertura(page)).toBe(0)
  expect(hash(page)).toBe('#/treino/jogo')
  expect(await quantas(page)).toBe(0)
})

test('open do BTN: arrastar para a direita não responde, porque não existe call', async ({ page }) => {
  await comPreferencias(page, { spots: [BTN], avancar: false })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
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
  await arrastarCartas(page, 0, -120)
  await page.waitForTimeout(300)
  expect(await quantas(page)).toBe(0)
  await responder(page)
})

test('range aberto: dá para responder, segura o avanço e destaca a mão; fechou, a próxima vem com ele guardado', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG] })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  await range(page).tap()
  await expect.poll(() => abertura(page)).toBe(1)
  await page.waitForTimeout(300)
  await acoes(page).first().click()
  await expect(page.locator('.celula.destaque')).toHaveCount(1)
  await page.waitForTimeout(2500)
  await naMao(page, '1/30')
  await range(page).tap()
  await naMao(page, '2/30')
  // Já nasce guardado: a mão nova não aparece nem por um instante com o range à vista.
  expect(await abertura(page)).toBe(0)
  await expect(page.locator('.celula.destaque')).toHaveCount(0)
})

test('o range se guarda no botão, na mesa desfocada, com Esc e com o voltar do Android, sem sair do jogo', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG], avancar: false })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const mesa = (await page.locator('.arena').boundingBox())!
  const fechos = [
    () => range(page).tap(),
    () => page.touchscreen.tap(mesa.width - 20, mesa.y + mesa.height - 60),
    () => page.keyboard.press('Escape'),
    () => page.goBack(),
  ]
  for (const fechar of fechos) {
    await range(page).tap()
    await expect.poll(() => abertura(page)).toBe(1)
    await fechar()
    await expect.poll(() => abertura(page)).toBe(0)
    expect(hash(page)).toBe('#/treino/jogo')
  }
  expect(await quantas(page)).toBe(0)
})

for (const densidade of [2, 2.625]) {
  test.describe(`tela de densidade ${densidade}`, () => {
    test.use({ deviceScaleFactor: densidade, viewport: { width: 412, height: 760 } })
    test('nenhuma linha entre as mãos do range, nem clara nem escura', async ({ page }) => {
      await comPreferencias(page, { spots: [VS_UTG] })
      await page.goto('/?seed=42#/livre')
      await iniciar(page)
      await range(page).tap()
      await expect.poll(() => abertura(page)).toBe(1)
      const caixa = async (mao: string) => (await page.locator(`.painel-range [data-mao="${mao}"]`).boundingBox())!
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

test('avançar sozinho: espera o tempo escolhido em Ajustes, mais no erro que no acerto', async ({ page }) => {
  await comPreferencias(page, { total: 0, esperaAcerto: 500, esperaErro: 2500 })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const vistas = new Set<string>()
  for (let i = 1; i <= 30 && vistas.size < 2; i++) {
    await naMao(page, String(i), { timeout: 5000 })
    await page.waitForTimeout(300)
    await acoes(page).first().click()
    const errou = (await nota(page).textContent())!.includes('Erro')
    vistas.add(errou ? 'erro' : 'acerto')
    await page.waitForTimeout(1300)
    await naMao(page, String(errou ? i : i + 1))
  }
  expect(vistas.size).toBe(2)
})

test('linha da mão: no erro, e só nele; em Ajustes, a barra de três posições muda para nunca ou sempre', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG], avancar: false })
  const linha = page.locator('.arena > .vizinhas')
  const conferir = async (noErro: number, noAcerto: number) => {
    await page.goto('/?seed=42#/livre')
    await iniciar(page)
    const vistas = new Set<string>()
    for (let i = 0; i < 25 && vistas.size < 2; i++) {
      await responder(page)
      const errou = (await nota(page).textContent())!.includes('Erro')
      vistas.add(errou ? 'erro' : 'acerto')
      await expect(linha).toHaveCount(errou ? noErro : noAcerto)
      if (errou && noErro) {
        await expect(linha.locator('.eu')).toHaveCount(1)
        // Fica fora da mesa.
        const mesa = (await page.locator('.mesa').boundingBox())!
        expect((await linha.boundingBox())!.y).toBeGreaterThan(mesa.y + mesa.height)
      }
      await seguir(page).click()
    }
    expect(vistas.size).toBe(2)
    await page.getByRole('button', { name: 'Encerrar' }).click()
  }
  const escolher = async (casa: number, nome: string) => {
    await page.goto('/#/ajustes')
    const barra = page.getByRole('slider', { name: 'Linha da mão' })
    await barra.fill(String(casa))
    await expect(barra).toHaveAttribute('aria-valuetext', nome)
    await expect(page.getByRole('button', { name: nome, exact: true })).toHaveAttribute('aria-pressed', 'true')
  }
  await conferir(1, 0)
  await escolher(2, 'Sempre')
  await conferir(1, 1)
  await escolher(0, 'Nunca')
  await conferir(0, 0)
})

test('pausar para a mão: o tempo para, e Continuar volta para ela', async ({ page }) => {
  await comPreferencias(page, { spots: [VS_UTG] })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const cartas = await page.locator('.carta').allTextContents()
  await page.waitForTimeout(300)
  await acoes(page).first().click()
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(onde(page)).toContainText('Mão 1 de 30')
  await page.waitForTimeout(2000)
  expect(await page.locator('.carta').allTextContents()).toEqual(cartas)
  // Já respondida: continuar vai para a próxima.
  await principal(page).click()
  await naMao(page, '2/30')
})

test('na pausa: a fita e puxar a mesa andam nas mãos, sem deixar responder de novo, e um botão volta para a atual', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  const primeira = await page.locator('.carta').allTextContents()
  // Na primeira mão não há para onde voltar.
  await puxarMesa(page, 0.5)
  await naMao(page, '1/30')
  await jogar(page, 2)
  const atual = await page.locator('.carta').allTextContents()

  await puxarMesa(page, 0.5)
  await expect(onde(page)).toContainText('Mão 2 de 30')
  await puxarMesa(page, 0.5)
  await expect(onde(page)).toContainText('Mão 1 de 30')
  expect(await page.locator('.carta').allTextContents()).toEqual(primeira)
  await expect(nota(page)).toBeVisible()
  for (const botao of await acoes(page).all()) await expect(botao).toBeDisabled()
  // Aqui as cartas andam junto com a mesa: não respondem.
  await arrastarCartas(page, -130, 0)
  await expect(onde(page)).toContainText('Mão 2 de 30')
  expect(await quantas(page)).toBe(2)
  await puxarMesa(page, -0.5)
  await expect(onde(page)).toContainText('Mão 3 de 30')
  await fita(page).first().click()
  await expect(onde(page)).toContainText('Mão 1 de 30')
  await expect(fita(page).first()).toHaveAttribute('aria-current', 'true')

  await principal(page).click()
  await naMao(page, '3/30')
  expect(await page.locator('.carta').allTextContents()).toEqual(atual)
  await expect(acoes(page).first()).toBeEnabled()
})

test('voltar do Android: pausa, o seguinte sai para o Início, e Continuar retoma a mesma mão', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=1#/livre')
  await iniciar(page)
  await responder(page)
  await page.goBack()
  await expect(principal(page)).toHaveText('Continuar')
  await page.goBack()
  // Voltou para a mesa, com o anel no ▶.
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(nota(page)).toBeVisible()
  expect(hash(page)).toBe('#/treino/jogo')
})

test('a página recarregou no meio do treino: volta na mesma mão, com as anteriores', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await page.goto('/?seed=1#/livre')
  await iniciar(page)
  await jogar(page, 2)
  const cartas = await page.locator('.carta').allTextContents()
  await page.reload()
  await naMao(page, '3/30')
  expect(await page.locator('.carta').allTextContents()).toEqual(cartas)
  await jogar(page, 1)
  const salvas = await sessoesSalvas(page)
  expect(salvas.map((s) => s.decisoes.length)).toEqual([3])
})

test('sair do app pausa', async ({ page }) => {
  await page.goto('/?seed=1#/livre')
  await iniciar(page)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(principal(page)).toHaveText('Continuar')
})

test('fim do treino livre: a última mão leva ao resultado', async ({ page }) => {
  await comPreferencias(page, { avancar: false, total: 10, spots: [BTN] })
  await page.goto('/?seed=42#/livre')
  await iniciar(page)
  await jogar(page, 9)
  await responder(page)
  await page.getByRole('button', { name: 'Ver resultado' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Open do BTN')
  await expect(page.getByRole('group', { name: /de 10 acertos$/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Treinar de novo' })).toBeVisible()
})

test.describe('computador (1440x840)', () => {
  test.use({ viewport: { width: 1440, height: 840 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  test('teclado: ← fold, → call, ↑ 3bet, espaço para a próxima, R para o range, P para a pausa', async ({ page }) => {
    await comPreferencias(page, { spots: [VS_UTG], avancar: false })
    await page.goto('/?seed=42#/livre')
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
    // Na pausa as mesmas setas andam nas mãos.
    await page.keyboard.press('p')
    await expect(onde(page)).toContainText('Mão 4 de 30')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowRight')
    await expect(onde(page)).toContainText('Mão 3 de 30')
    await page.keyboard.press('Space')
    await naMao(page, '4/30')
    expect(await quantas(page)).toBe(3)
  })

  test('mouse: arrastar as cartas responde, com o range aberto também', async ({ page }) => {
    await comPreferencias(page, { spots: [VS_UTG], avancar: false })
    await page.goto('/?seed=42#/livre')
    await iniciar(page)
    await range(page).click()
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

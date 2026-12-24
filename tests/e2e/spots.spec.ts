import { expect, test, type Page } from '@playwright/test'
import { spotsSemBorda } from '../../src/domain/sorteio.ts'
import { arrastar, centro, comPreferencias, deslizar, semSobraNaLargura } from './apoio.ts'
import { SPOTS, comHistorico, foldaTudo, sessaoJogada } from './historico.ts'

const BB = 'bb-vs-utg-2.5x-100bb'
const BTN = 'btn-rfi-2.5x-100bb'
const leitura = (page: Page) => page.locator('.leitura')
const desafioNoBB = sessaoJogada({ id: 'd1', spot: BB, joga: foldaTudo })

/** Cada mão encosta na vizinha: sem espaço, borda ou contorno que vire linha. */
async function semLinhaEntreAsMaos(page: Page) {
  const problemas = await page.locator('.grade').evaluate((grade) => {
    const celulas = [...grade.children] as HTMLElement[]
    const caixas = celulas.map((c) => c.getBoundingClientRect())
    return celulas.flatMap((c, i) => {
      const e = getComputedStyle(c)
      const [aqui, direita, embaixo] = [caixas[i]!, caixas[i + 1], caixas[i + 13]]
      const ruins = [
        e.borderTopWidth !== '0px' && 'borda',
        e.outlineStyle !== 'none' && 'contorno',
        e.boxShadow !== 'none' && 'sombra',
        i % 13 < 12 && Math.abs(direita!.left - aqui.right) > 0.01 && 'vão ao lado',
        embaixo && Math.abs(embaixo.top - aqui.bottom) > 0.01 && 'vão embaixo',
        !Number.isInteger(aqui.width) && 'largura quebrada',
      ].filter(Boolean)
      return ruins.map((r) => `${c.dataset.mao}: ${r}`)
    })
  })
  expect(problemas).toEqual([])
}

for (const tela of [{ width: 360, height: 560 }, { width: 390, height: 800 }]) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('a lista diz quanto cada spot joga, os desafios e o acerto, e abre o spot', async ({ page }) => {
      await comHistorico(page, [desafioNoBB])
      await page.goto('/#/spots')
      await expect(page.locator('.item-spot')).toHaveCount(SPOTS.length)
      const bb = page.locator('.item-spot', { hasText: 'BB vs open do UTG' })
      await expect(bb).toContainText(/Joga \d+% das mãos/)
      await expect(bb).toContainText('1 desafio em 30 dias')
      await expect(bb.locator('strong')).toContainText(/^\d+%/)
      await expect(page.locator('.item-spot', { hasText: 'Open do BTN' })).toContainText('Sem desafio em 30 dias')
      await semSobraNaLargura(page)

      await bb.click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('BB vs open do UTG')
      await expect(page.locator('.grade .celula')).toHaveCount(169)
      await semSobraNaLargura(page)
      await page.getByRole('link', { name: 'Voltar' }).click()
      await expect(page.locator('.item-spot')).toHaveCount(SPOTS.length)
    })

    test('nenhuma linha entre as mãos, na lente Range e na Borda', async ({ page }) => {
      await page.goto(`/#/spot/${BB}`)
      await semLinhaEntreAsMaos(page)
      await page.getByRole('button', { name: 'Borda' }).click()
      await semLinhaEntreAsMaos(page)
    })

    test('deslizar o dedo de lado lê mão por mão', async ({ page }) => {
      await page.goto(`/#/spot/${BB}`)
      await expect(leitura(page)).toContainText('Toque ou deslize o dedo')
      const largura = (await page.locator('[data-mao="AA"]').boundingBox())!.width
      await arrastar(page, await centro(page, '[data-mao="AKs"]'), largura * 3, 0)
      await expect(leitura(page).locator('b')).toHaveText('ATs')
    })

    test('deslizar o dedo para cima, em cima da grade, rola a página', async ({ page }) => {
      await page.goto(`/#/spot/${BB}`)
      const { x, y } = await centro(page, '[data-mao="TT"]')
      await deslizar(page, x, y, 0, -200)
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
    })
  })
}

test('lente Range: KQs é 70% call e 30% 3bet, e quantas vezes você errou', async ({ page }) => {
  await comHistorico(page, [desafioNoBB])
  await page.goto(`/#/spot/${BB}`)
  await page.locator('[data-mao="KQs"]').click()
  await expect(leitura(page)).toContainText('KQscall 70%, 3bet 30%')
  const errada = desafioNoBB.decisoes.find((d) => d.nota === 'erro')!.mao
  await page.locator(`[data-mao="${errada}"]`).click()
  const vezes = desafioNoBB.decisoes.filter((d) => d.mao === errada).length
  await expect(leitura(page)).toContainText(`Você errou ${vezes} de ${vezes} nos desafios`)
  const naoCaiu = ['72o', '82o', '92o'].find((m) => !desafioNoBB.decisoes.some((d) => d.mao === m))!
  await page.locator(`[data-mao="${naoCaiu}"]`).click()
  await expect(leitura(page)).toContainText('Ainda não caiu num desafio')
})

test('lente Borda: na troca de ação, a alguns passos dela, e a mão lida continua a mesma ao trocar de lente', async ({ page }) => {
  const { niveis } = SPOTS.find((s) => s.id === BTN)!
  const comNivel = (n: number) => Object.keys(niveis).find((m) => niveis[m] === n)!
  await page.goto(`/#/spot/${BTN}`)
  await page.locator(`[data-mao="${comNivel(1)}"]`).click()
  await page.getByRole('button', { name: 'Borda' }).click()
  await expect(leitura(page)).toContainText(comNivel(1))
  await expect(leitura(page)).toContainText('Bem na troca de ação')
  await page.locator(`[data-mao="${comNivel(2)}"]`).click()
  await expect(leitura(page)).toContainText('A 1 passo da troca')
  await page.locator(`[data-mao="${comNivel(3)}"]`).click()
  await expect(leitura(page)).toContainText('A 2 passos da troca')
  await expect(page.locator('.legenda')).toHaveText('só a trocabordaborda larga')
})

test('range em texto, com a fonte e a versão', async ({ page }) => {
  await page.goto(`/#/spot/${BB}`)
  await expect(page.locator('.em-texto')).toContainText('3bet 11bbQQ+, AKs')
  await expect(page.locator('.em-texto')).toContainText('KQs (70%)')
  await expect(page.locator('.fonte')).toContainText(/^Fonte: .+ \(versão \d+\)$/)
})

test('range que mudou: diz quantas mãos de desafio são de outra versão', async ({ page }) => {
  const velho = { ...desafioNoBB, decisoes: desafioNoBB.decisoes.map((d) => ({ ...d, versao: 0 })) }
  await comHistorico(page, [velho])
  await page.goto(`/#/spot/${BB}`)
  await expect(page.locator('.detalhe')).toContainText('O range mudou: 30 mãos de outras versões ficaram fora da conta.')
})

test('"Estudar este spot" abre o estudo só dele, com a sua dificuldade; "Ver minha evolução aqui" abre a página dele', async ({ page }) => {
  expect(spotsSemBorda(SPOTS)).toEqual([])
  await comPreferencias(page, { tipo: 'dificil', n: 1, total: 10 })
  await page.goto(`/#/spot/${BTN}`)
  await page.getByRole('button', { name: 'Estudar este spot' }).click()
  await expect(page.locator('.placa')).toContainText('Open do BTN')
  await expect(page.locator('.placa')).toContainText('Estudo')
  await expect(page.locator('.placa')).toContainText('10')
  await page.goBack()
  await page.getByRole('link', { name: 'Ver minha evolução aqui' }).click()
  await expect(page).toHaveURL(new RegExp(`#/evolucao/${BTN}$`))
  await expect(page.locator('.nomes h1[aria-hidden=false]')).toHaveText('Open do BTN')
})

test('endereços antigos: progresso leva à Evolução, no mesmo spot; spot que não existe leva à lista', async ({ page }) => {
  await page.goto('/#/progresso')
  await expect(page).toHaveURL(/#\/evolucao$/)
  await page.goto(`/#/progresso/${BTN}`)
  await expect(page).toHaveURL(new RegExp(`#/evolucao/${BTN}$`))
  await page.goto('/#/spot/spot-que-sumiu')
  await expect(page).toHaveURL(/#\/spots$/)
  await expect(page.locator('.item-spot')).toHaveCount(SPOTS.length)
})

test.describe('computador (1440x840)', () => {
  test.use({ viewport: { width: 1440, height: 840 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })

  test('lista, grade e texto lado a lado, sem rolar; passar o mouse lê a mão e as setas andam', async ({ page }) => {
    await page.goto('/#/spots')
    await expect(page.locator('.item-spot[aria-current]')).toContainText(SPOTS[0]!.name)
    await semLinhaEntreAsMaos(page)
    await page.locator('[data-mao="77"]').hover()
    await expect(leitura(page)).toContainText('77')
    await page.locator('[data-mao="77"]').click()
    await page.keyboard.press('ArrowDown')
    await expect(leitura(page)).toContainText('76o')

    await page.locator('.item-spot', { hasText: 'Open do BTN' }).click()
    await expect(page).toHaveURL(new RegExp(`#/spot/${BTN}$`))
    await expect(page.locator('.item-spot[aria-current]')).toContainText('Open do BTN')
    await expect(page.locator('.em-texto')).toContainText('Open 2.5bb')
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
    await semSobraNaLargura(page)
  })
})

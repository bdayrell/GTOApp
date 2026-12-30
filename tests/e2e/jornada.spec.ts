import { expect, type Page } from '@playwright/test'
import type { PassoVencido } from '../../src/domain/progresso.ts'
import { acaoDominante } from '../../src/domain/simplificacao.ts'
import type { Mao } from '../../src/domain/maos.ts'
import { rotuloDaAcao, type IdAcao } from '../../src/domain/spot.ts'
import { comPreferencias, naMao, progressoSalvo, semSobraNaLargura, sessoesSalvas, test as base } from './apoio.ts'
import { SPOTS, comHistorico, foldaTudo, sessaoJogada } from './historico.ts'

/** Aqui os spots abrem um a um. Os de teste, nesta ordem: Open do BTN, BTN vs open do UTG e Open do SB. */
const test = base.extend({
  page: async ({ page }, use) => {
    await comPreferencias(page, { todosAbertos: false, avancar: false })
    await use(page)
  },
})
const BTN = 'btn-rfi-2.5x-100bb'
const VS_UTG = 'btn-vs-utg-2.5x-100bb'
const venceu = (spot: string, passo: string, haDias = 0): PassoVencido[] => [
  { id: `${spot}/${passo}`, spot, passo, em: Date.now() - haDias * 86_400_000, sessao: 'x' },
]

const ficha = (page: Page) => page.getByRole('button', { name: /^Passos de/ })
const titulo = (page: Page) => page.getByRole('heading', { level: 1 })
const passoAtual = (page: Page) => page.locator('.jornada > header p')

/** Joga as mãos que faltam. Por padrão, sempre a ação que o range mais joga. */
async function jogar(page: Page, maos: number, idDoSpot = BTN, joga = (certa: IdAcao) => certa) {
  const spot = SPOTS.find((s) => s.id === idDoSpot)!
  for (let i = 0; i < maos; i++) {
    await expect(page.locator('.carta')).toHaveCount(2)
    const nomes = await page.locator('.carta').evaluateAll((cs) => cs.map((c) => c.getAttribute('aria-label')!))
    // "A de copas" e "K de ouros": AKo. A mais alta já vem primeiro.
    const [[a, naipeA], [b, naipeB]] = nomes.map((n) => n.split(' de ')) as [string[], string[]]
    const mao = `${a}${b}${a === b ? '' : naipeA === naipeB ? 's' : 'o'}` as Mao
    await page.waitForTimeout(280)
    await page.locator('.botoes').getByRole('button', { name: rotuloDaAcao(spot, joga(acaoDominante(spot.simples[mao]!))), exact: true }).click()
    await expect(page.locator('.meio.nota')).toBeVisible()
    await page.waitForTimeout(280)
    await page.locator('.seguir').click()
  }
}

test('primeira vez: a ficha de 10 está na largada do Open do BTN, e os outros spots esperam na névoa', async ({ page }) => {
  await page.goto('/')
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(passoAtual(page)).toHaveText('Base')
  await expect(ficha(page)).toContainText('10')
  await page.getByRole('button', { name: 'Treino livre' }).click()
  // Na mesa, só a ficha do spot que já abriu.
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  await page.getByRole('link', { name: 'Voltar ao Início' }).click()
  await expect(ficha(page)).toBeVisible()

  await page.goto('/#/spots')
  await expect(page.locator('.faixa.nevoa')).toHaveCount(2)
  await page.locator('.faixa.nevoa').first().click()
  // O range fica à vista; treinar é que espera.
  await expect(page.locator('.grade .celula')).toHaveCount(169)
  await expect(page.locator('.fechado')).toHaveText('Abre quando você dominar o Open do BTN.')
  await expect(page.getByRole('button', { name: 'Treinar este spot' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Ver minha evolução aqui' })).toHaveCount(0)

  // A Evolução também só mostra o que abriu.
  await page.goto('/#/evolucao')
  await expect(page.locator('.ponto')).toHaveCount(2)
})

test('a Evolução mostra o spot treinado antes de a jornada chegar nele', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: VS_UTG })])
  await page.goto('/#/evolucao')
  await expect(page.locator('.mapas li b')).toHaveText(['Open do BTN', 'BTN vs open do UTG'])
})

test('os passos não mostram as regras: nem número de mãos, nem dificuldade, nem quanto precisa acertar', async ({ page }) => {
  await comHistorico(page, [], venceu(BTN, 'cume'))
  for (const spot of [BTN, VS_UTG]) {
    await page.goto(`/#/spot/${spot}`)
    await expect(page.locator('.passos button').first()).toBeVisible()
    expect(await page.locator('.passos small').allTextContents()).not.toContainEqual(expect.stringMatching(/\d|Easy|Medium|Hard|range/i))
  }
})

test('a base tem o range à mão, conta como estudo, e quem sai no meio continua de onde parou', async ({ page }) => {
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Iniciar Base' }).click()
  await naMao(page, '1/30')
  await expect(page.locator('.puxador')).toBeVisible()
  await jogar(page, 3)
  // O voltar do Android pausa, e o seguinte sai do treino.
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar' }).first()).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar Base, 3 de 30' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar Base, 3 de 30' }).click()
  await naMao(page, '4/30')
  const { sessoes, passos } = await progressoSalvo(page)
  expect(sessoes.map((s) => [s.tipo, s.modo, s.passo])).toEqual([['jornada', 'estudo', { spot: BTN, passo: 'base' }]])
  expect(passos).toEqual([])
})

test('o X no meio de um passo volta para o Início sem resultado; ele espera na mão seguinte, mesmo com um treino livre no meio e o app fechado', async ({ page, context }) => {
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Iniciar Base' }).click()
  await jogar(page, 2)
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  await expect(page.locator('.meio.nota')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar ao Início' }).click()
  await expect(page.getByRole('button', { name: 'Continuar Base, 3 de 30' })).toBeVisible()
  await expect(page.getByText('Treinar de novo')).toHaveCount(0)

  await page.getByRole('button', { name: 'Treino livre' }).click()
  await page.getByRole('button', { name: 'Iniciar' }).click()
  await jogar(page, 1)
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('button', { name: 'Treinar de novo' })).toHaveCount(0)

  const outra = await context.newPage()
  await page.close()
  await outra.goto('/')
  await outra.getByRole('button', { name: 'Continuar Base, 3 de 30' }).click()
  await naMao(outra, '4/30')
  // Voltar daqui pausa, e depois cai no Início, não em outra tela do treino.
  await outra.goBack()
  await outra.goBack()
  await expect(ficha(outra)).toBeVisible()
})

test('direto para a subida: acertando tudo ela é vencida, a ficha sobe e o próximo passo é o cume', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/?seed=42')
  await ficha(page).click()
  const folha = page.getByRole('dialog', { name: 'Open do BTN' })
  await expect(folha.getByRole('button', { name: /^Cume/ })).toBeDisabled()
  await folha.getByRole('button', { name: /^Subida/ }).click()
  await naMao(page, '1/30')
  await expect(page.locator('.puxador')).toHaveCount(0)
  await jogar(page, 30)
  await expect(titulo(page)).toHaveText('Subida: Open do BTN')
  await expect(page.locator('.conta-do-passo')).toHaveText('Subida: passou!')
  await expect(page.getByRole('button', { name: 'Seguir a trilha' })).toBeInViewport({ ratio: 1 })
  expect((await progressoSalvo(page)).passos.map((p) => p.id)).toEqual([`${BTN}/subida`])
  await page.getByRole('link', { name: 'Fechar' }).or(page.getByRole('button', { name: 'Fechar' })).click()
  await expect(passoAtual(page)).toHaveText('Cume')
})

test('subida sem 24 acertos: diz quantos faltaram, nada é vencido, e a próxima ação é estudar os erros', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/?seed=42')
  await ficha(page).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Subida/ }).click()
  await jogar(page, 30, BTN, () => 'fold')
  await expect(page.locator('.conta-do-passo')).toHaveText(/^Faltaram \d+ acertos para passar\.$/)
  await expect(page.locator('.pe .principal').first()).toHaveText('Estudar os erros')
  await expect(page.locator('.pe .secundario').first()).toHaveText('Tentar de novo')
  expect((await progressoSalvo(page)).passos).toEqual([])
})

test('dominar o Open do BTN tira o BTN vs UTG da névoa, e a medalha do Insane aparece no spot dominado', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: BTN })], venceu(BTN, 'cume'))
  await page.goto('/')
  await expect(titulo(page)).toHaveText('BTN vs open do UTG')
  await page.goto('/#/spots')
  await expect(page.locator('.faixa.dominado')).toHaveCount(1)
  await expect(page.locator('.faixa.nevoa')).toHaveCount(1)
  await page.locator('.faixa.dominado').click()
  await expect(page.locator('.passos button')).toHaveText([/^Base/, /^Subida/, /^Cume/, /^Insane/])
  await page.getByRole('button', { name: /^Insane/ }).click()
  await naMao(page, '1/30')
})

test('vencer o cume do primeiro spot: a ficha chega ao topo na montanha dele, e só então aparece a seguinte', async ({ page }) => {
  test.setTimeout(90_000)
  await comHistorico(page, [], venceu(BTN, 'subida'))
  await page.goto('/?seed=42')
  await page.getByRole('button', { name: 'Iniciar Cume' }).click()
  await jogar(page, 30)
  await expect(page.locator('.conta-do-passo')).toHaveText('Open do BTN dominado!')
  await page.getByRole('button', { name: 'Ver a próxima montanha' }).click()
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(passoAtual(page)).toHaveText('Dominado')
  await expect(titulo(page)).toHaveText('BTN vs open do UTG')
})

test('dominado e 20 dias sem treino: a faixa esfria e diz há quanto tempo, mas não volta para a névoa', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: BTN, haDias: 20 })], venceu(BTN, 'cume', 20))
  await page.goto('/#/spots')
  await expect(page.locator('.faixa.dominado.fria')).toContainText(/(19|20) dias sem treino/)
})

test('travessia: as mãos vêm do spot novo e dos que já foram dominados', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: BTN })], [...venceu(BTN, 'cume'), ...venceu(VS_UTG, 'cume')])
  await page.goto('/?seed=42')
  await expect(passoAtual(page)).toHaveText('Travessia')
  await page.getByRole('button', { name: 'Iniciar Travessia' }).click()
  await naMao(page, '1/30')
  const lugares = new Set<string>()
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(280)
    await page.locator('.botoes .acao').first().click()
    await expect(page.locator('.meio.nota')).toBeVisible()
    await page.waitForTimeout(280)
    await page.locator('.seguir').click()
  }
  for (const d of (await sessoesSalvas(page)).at(-1)!.decisoes) lugares.add(d.spot)
  expect(lugares).toEqual(new Set([BTN, VS_UTG]))
})

test('recomeçar a jornada volta à largada e guarda todas as mãos', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: BTN })], venceu(BTN, 'cume'))
  await page.goto('/#/ajustes')
  await page.getByRole('button', { name: 'Recomeçar a jornada' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Recomeçar' }).click()
  await expect(page.getByRole('button', { name: 'Recomeçar a jornada' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Treinar' }).click()
  await expect(titulo(page)).toHaveText('Open do BTN')
  await expect(passoAtual(page)).toHaveText('Base')
  const { sessoes, passos } = await progressoSalvo(page)
  expect([sessoes[0]!.decisoes.length, passos.length]).toEqual([30, 0])
})

test('"Abrir todos os spots" libera o treino livre e o reforço, sem mexer na jornada', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'x', spot: VS_UTG, joga: foldaTudo })])
  await page.goto('/')
  await page.getByRole('button', { name: 'Reforço' }).click()
  await expect(page.getByRole('dialog').locator('.leak')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.goto('/#/ajustes')
  await page.getByRole('switch', { name: /Abrir todos os spots/ }).click()
  await page.getByRole('link', { name: 'Treinar' }).click()
  await expect(titulo(page)).toHaveText('Open do BTN')
  await page.getByRole('button', { name: 'Reforço' }).click()
  await expect(page.getByRole('dialog').locator('.leak').first()).toContainText('BTN vs open do UTG')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Treino livre' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(3)
})

for (const tela of [{ width: 320, height: 568 }, { width: 360, height: 560 }, { width: 390, height: 800 }, { width: 412, height: 915 }, { width: 1440, height: 840 }]) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela, isMobile: tela.width < 860 })
    test('a cena inteira cabe na tela, nada toca o menu e tudo dá para tocar', async ({ page }) => {
      await comHistorico(page, [], venceu(BTN, 'subida'))
      await page.goto('/')
      await semSobraNaLargura(page)
      const menu = (await page.getByRole('navigation').boundingBox())!
      const nome = (await page.locator('.jornada > header').boundingBox())!
      const alvos = [ficha(page), page.getByRole('button', { name: 'Iniciar Cume' }), page.getByRole('button', { name: 'Reforço' }), page.getByRole('button', { name: 'Treino livre' })]
      for (const alvo of alvos) {
        await expect(alvo).toBeInViewport({ ratio: 1 })
        const c = (await alvo.boundingBox())!
        expect(Math.min(c.width, c.height)).toBeGreaterThanOrEqual(34)
        if (menu.y > 100) expect(c.y + c.height).toBeLessThanOrEqual(menu.y + 2)
      }
      const vazia = (await page.locator('.peca.vazia').boundingBox())!
      if (tela.width < 860) expect(vazia.y).toBeGreaterThanOrEqual(nome.y + nome.height)
    })
  })
}

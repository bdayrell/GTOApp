import { readFile } from 'node:fs/promises'
import { expect, type Page } from '@playwright/test'
import { familiaDaMao } from '../../src/domain/familias.ts'
import { comPreferencias, contador, deslizar, iniciar, semSobraNaLargura, sessoesSalvas, test } from './apoio.ts'
import { SPOTS, comHistorico, foldaA, foldaTudo, sessaoJogada } from './historico.ts'

const VS_UTG = 'btn-vs-utg-2.5x-100bb'
const BTN = 'btn-rfi-2.5x-100bb'
const SB = 'sb-rfi-3x-100bb'
const nomeDe = (id: string) => SPOTS.find((s) => s.id === id)!.name

/** Folda todas as mãos de jogo no open do BTN, erra uma família contra o UTG e joga o SB sem errar. */
const HISTORICO = [
  sessaoJogada({ id: 'a', spot: VS_UTG, haDias: 6, joga: foldaA('Ax suited') }),
  sessaoJogada({ id: 'b', spot: VS_UTG, haDias: 5, joga: foldaA('Ax suited') }),
  sessaoJogada({ id: 'c', spot: BTN, haDias: 4, joga: foldaTudo }),
  sessaoJogada({ id: 'd', spot: SB, haDias: 3 }),
  sessaoJogada({ id: 'e', spot: BTN, haDias: 2, joga: foldaTudo }),
]
const TELAS = [
  { width: 360, height: 560 },
  { width: 390, height: 800 },
  { width: 412, height: 760 },
]
const nomeDaPagina = (page: Page) => page.getByRole('heading', { level: 1 })
const pagina = (page: Page, nome: string) => page.getByRole('region', { name: nome })
const paisagem = (page: Page) => page.locator('.vale canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL())

for (const tela of TELAS) {
  test.describe(`${tela.width}x${tela.height}`, () => {
    test.use({ viewport: tela })

    test('deslizar na página, no nome e sobre o mapa troca de spot; rolar para baixo não', async ({ page }) => {
      await comHistorico(page, HISTORICO)
      await page.goto('/#/evolucao')
      await expect(nomeDaPagina(page)).toHaveText('Todos os spots')
      await semSobraNaLargura(page)
      const antes = await paisagem(page)
      const paraOLado = -tela.width * 0.6

      // Na página.
      await deslizar(page, tela.width * 0.8, tela.height * 0.55, paraOLado, 0)
      await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
      await expect.poll(() => paisagem(page)).not.toBe(antes)

      // Rolar para baixo, mesmo torto, rola a página e não troca de spot.
      const rolagem = () => pagina(page, nomeDe(BTN)).evaluate((e) => e.scrollTop)
      for (const dx of [0, -40, 40]) {
        const de = await rolagem()
        await deslizar(page, tela.width / 2, tela.height * 0.6, dx, -120)
        await expect.poll(rolagem).toBeGreaterThan(de)
        await page.waitForTimeout(250)
        await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
      }
      const sobra = await page.locator('.paginas').evaluate((c) => c.scrollLeft % c.clientWidth)
      expect(sobra).toBeLessThan(1)

      // Sobre o mapa: de pé rola, de lado troca.
      const mapa = pagina(page, nomeDe(BTN)).locator('.grade')
      await mapa.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      const c = (await mapa.boundingBox())!
      const [x, y] = [c.x + c.width * 0.8, tela.height * 0.55]
      expect(y).toBeGreaterThan(c.y)
      expect(y).toBeLessThan(c.y + c.height)
      const de = await rolagem()
      await deslizar(page, x, y, 0, 60)
      await expect.poll(rolagem).toBeLessThan(de)
      await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
      await deslizar(page, x, y, paraOLado, 0)
      await expect(nomeDaPagina(page)).toHaveText(nomeDe(VS_UTG))

      // No nome.
      await page.waitForTimeout(400)
      await deslizar(page, tela.width * 0.8, 66, paraOLado, 0)
      await expect(nomeDaPagina(page)).toHaveText(nomeDe(SB))
      await page.waitForTimeout(400)
      await deslizar(page, tela.width * 0.2, 66, tela.width * 0.6, 0)
      await expect(nomeDaPagina(page)).toHaveText(nomeDe(VS_UTG))
    })

    test('o nome do spot aparece inteiro, e o próximo cortado na direita', async ({ page }) => {
      await comHistorico(page, HISTORICO)
      for (const [i, id] of ['', BTN, VS_UTG, SB].entries()) {
        await page.goto(`/#/evolucao/${id}`)
        await page.reload()
        const nomes = page.locator('.nomes h1')
        await expect(nomes.nth(i)).toHaveAttribute('aria-hidden', 'false')
        await page.evaluate(() => document.fonts.ready)
        const atual = (await nomes.nth(i).boundingBox())!
        expect(atual.x).toBeGreaterThanOrEqual(0)
        expect(atual.x + atual.width).toBeLessThanOrEqual(tela.width)
        if (i === 3) continue
        const proximo = (await nomes.nth(i + 1).boundingBox())!
        expect(proximo.x).toBeGreaterThan(atual.x + atual.width)
        expect(proximo.x).toBeLessThan(tela.width)
        expect(proximo.x + proximo.width).toBeGreaterThan(tela.width)
      }
    })

    test('resultado: a ficha, a explicação e os dois botões cabem na tela, e nada passa na largura', async ({ page }) => {
      await comHistorico(page, HISTORICO)
      await page.goto('/#/relatorio/e')
      await expect(page.locator('.moeda')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.leitura-do-jogador')).toBeInViewport({ ratio: 1 })
      await semSobraNaLargura(page)
      for (const nome of ['Estudar os erros', 'Treinar de novo']) {
        const botao = page.getByRole('button', { name: nome })
        await expect(botao).toBeInViewport({ ratio: 1 })
        expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(48)
      }
      await expect(page.getByRole('navigation')).toHaveCount(0)
    })
  })
}

test('no mapa não há linha entre as mãos, e tocar numa mão diz o range e quantas vezes errou', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto(`/#/evolucao/${BTN}`)
  const mapa = pagina(page, nomeDe(BTN)).locator('.grade')
  const vaos = await mapa.locator('.celula').evaluateAll((cs) => {
    const c = cs.map((x) => x.getBoundingClientRect())
    const lado = c.flatMap((r, i) => (i % 13 === 12 ? [] : [Math.abs(c[i + 1]!.left - r.right)]))
    const baixo = c.slice(0, -13).map((r, i) => Math.abs(c[i + 13]!.top - r.bottom))
    return Math.max(...lado, ...baixo, ...cs.map((x) => parseFloat(getComputedStyle(x).borderTopWidth)))
  })
  expect(vaos).toBeLessThan(0.02)
  const errada = HISTORICO[2]!.decisoes.find((d) => d.nota === 'erro')!.mao
  await mapa.locator(`[data-mao="${errada}"]`).click()
  await expect(pagina(page, nomeDe(BTN)).locator('.mapa .sub')).toContainText(new RegExp(`^${errada} .*Errou \\d+ de \\d+`))
})

test('mapa trancado até 60 mãos no spot: com 30, cadeado e nenhuma mão para tocar', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto(`/#/evolucao/${SB}`)
  const sb = pagina(page, nomeDe(SB))
  await expect(sb.getByRole('img', { name: 'Trancado: 30 de 60 mãos neste spot' })).toBeVisible()
  await expect(sb.locator('.cadeado')).toContainText('30/60')
  await expect(sb.locator('.ofuscado')).toHaveAttribute('inert', '')
  await expect(pagina(page, nomeDe(BTN)).locator('.cadeado')).toHaveCount(0)
})

test('mãos para rever: erros antes dos acertos, os grosseiros primeiro; a mão fechada só mostra a troca, e tocar abre a linha dela', async ({ page }) => {
  const desafio = sessaoJogada({ id: 'x', spot: BTN, joga: foldaTudo })
  desafio.decisoes.push({ ...desafio.decisoes.find((d) => d.nota === 'melhor')!, lento: true, ms: 7000 })
  await comHistorico(page, [desafio])
  await page.goto('/#/relatorio/x')
  const rever = page.locator('.rever')
  await expect(rever.locator('h2')).toHaveText([/^Erros \d+$/, 'Acertos para rever 1'])
  const classes = await rever.locator('details').evaluateAll((ds) => ds.map((d) => d.className))
  const ordem = ['grosseiro', 'marginal', 'aceita', 'lento']
  expect(classes).toEqual([...classes].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b)))
  const primeira = rever.locator('details').first()
  await expect(primeira.locator('summary')).toHaveText(/^\w+FoldOpen$/)
  await expect(primeira.locator('.vizinhas')).toBeHidden()
  await primeira.locator('summary').click()
  await expect(primeira.locator('.vizinhas')).toBeVisible()
  await expect(primeira).toContainText('Erro grosseiro')
})

test('seta ao lado do acerto: desce quando o treino fica abaixo da média dos anteriores, sobe quando fica acima', async ({ page }) => {
  await comHistorico(page, [
    sessaoJogada({ id: 'bom', spot: BTN, haDias: 3 }),
    sessaoJogada({ id: 'ruim', spot: BTN, haDias: 2, joga: foldaTudo }),
    sessaoJogada({ id: 'volta', spot: BTN, haDias: 1 }),
  ])
  for (const [id, classe, nome] of [['ruim', 'ruim', /abaixo da sua média/], ['volta', 'bom', /acima da sua média/]] as const) {
    await page.goto(`/#/relatorio/${id}`)
    await expect(page.getByRole('img', { name: nome })).toHaveClass(`rumo ${classe}`)
  }
  await page.goto('/#/relatorio/bom')
  await expect(page.locator('.placar .rumo')).toHaveCount(0)
})

test('a mira e os leaks de quem folda demais no BTN', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto('/#/evolucao')
  await expect(pagina(page, 'Todos os spots')).toContainText('BTN open: tight.')
  await expect(pagina(page, 'Todos os spots').locator('.leak h3')).toHaveText(['Open do BTN: fold demais', 'BTN vs open do UTG: fold demais'])
  await expect(pagina(page, 'Todos os spots').locator('.acertos li')).toHaveCount(5)
  const btn = pagina(page, nomeDe(BTN))
  await expect(btn).toContainText('Você folda mais do que o range pede.')
  // Mão mista em que o fold é aceito não conta como erro.
  const doBtn = [HISTORICO[2]!, HISTORICO[4]!]
  const erros = doBtn.map((s) => s.decisoes.filter((d) => d.nota === 'erro').length)
  await expect(btn.locator('.balanca')).toContainText(`${erros[0]! + erros[1]!} de 30Loose 0%0 de 30`)
  await expect(btn.locator('.acertos li')).toHaveText(erros.map((e) => `${Math.round(((30 - e) / 30) * 100)}%`))
})

test('"Reforçar" num leak de uma família só abre 15 mãos dela naquele spot', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await comHistorico(page, HISTORICO)
  await page.goto(`/#/evolucao/${VS_UTG}`)
  const cartao = pagina(page, nomeDe(VS_UTG)).locator('.leak', { hasText: 'Ax suited' })
  await cartao.getByRole('button', { name: 'Reforçar' }).click()
  await expect(contador(page)).toHaveText('1/15')
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao').first().click()
    await page.waitForTimeout(300)
    await page.locator('.seguir').click()
  }
  const estudo = (await sessoesSalvas(page)).at(-1)!
  expect(estudo.modo).toBe('estudo')
  expect(new Set(estudo.decisoes.map((d) => familiaDaMao(d.mao)))).toEqual(new Set(['Ax suited']))
})

test('"Reforço" no Início abre com o maior leak, e reforçar treina aquela família', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await comHistorico(page, HISTORICO.slice(0, 2))
  await page.goto('/')
  await page.getByRole('button', { name: /^Reforço/ }).click()
  const folha = page.getByRole('dialog', { name: 'Reforço' })
  await expect(folha.locator('.leak h3')).toHaveText('BTN vs open do UTG: fold demais')
  await folha.getByRole('button', { name: 'Reforçar' }).click()
  await expect(contador(page)).toHaveText('1/15')
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  expect(familiaDaMao((await sessoesSalvas(page)).at(-1)!.decisoes[0]!.mao)).toBe('Ax suited')
})

test('do resultado do desafio, um toque leva ao estudo dos erros: só as mãos erradas, e a que errar de novo volta', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  const desafio = sessaoJogada({ id: 'x', spot: BTN, joga: foldaA('Ax offsuit') })
  const erradas = new Set(desafio.decisoes.filter((d) => d.nota === 'erro').map((d) => d.mao))
  expect(erradas.size).toBeGreaterThan(0)
  await comHistorico(page, [desafio])
  await page.goto('/#/relatorio/x')
  await page.getByRole('button', { name: 'Estudar os erros' }).click()

  await expect(contador(page)).toHaveText(`1/${erradas.size}`)
  // Folda a primeira de novo: ela volta, e o total cresce em um. Depois acerta tudo.
  const total = erradas.size + 1
  for (let i = 0; i < total; i++) {
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao')[i === 0 ? 'first' : 'last']().click()
    await expect(contador(page)).toHaveText(`${i + 1}/${total}`)
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: i < total - 1 ? 'Próxima' : 'Ver resultado' }).click()
  }
  await expect(page.locator('.acerto')).toHaveText(`${erradas.size}/${total}`)
  // Com menos de 10 mãos ainda não dá para dizer quem você foi na mesa.
  await expect(page.locator('.ficha-do-jogador')).toHaveCount(0)
  const estudo = (await sessoesSalvas(page)).at(-1)!
  expect(estudo.modo).toBe('estudo')
  expect(new Set(estudo.decisoes.map((d) => d.mao))).toEqual(erradas)
})

test('"Treinar de novo" começa outro desafio igual, e voltar não cai no resultado antigo', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto('/#/evolucao')
  await page.goto('/#/relatorio/e')
  await page.getByRole('button', { name: 'Treinar de novo' }).click()
  await expect(contador(page)).toHaveText('1/30')
  await page.goBack()
  await expect(page.locator('.onde')).toContainText(nomeDe(BTN))
  await expect(page.locator('.onde')).toContainText('Desafio Hard, mão 1 de 30')
  await page.goBack()
  await expect(nomeDaPagina(page)).toHaveText('Todos os spots')
})

test('Todos os spots: um cartão por spot, na ordem de aprender; tocar abre o mapa dele, e dá para voltar', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto('/#/evolucao')
  const cartoes = pagina(page, 'Todos os spots').locator('.mapas a')
  await expect(cartoes.locator('b')).toHaveText([nomeDe(BTN), nomeDe(VS_UTG), nomeDe(SB)])
  await expect(cartoes.nth(0)).toContainText('tight')
  // O SB tem 30 das 60 mãos.
  await expect(cartoes.nth(2).getByRole('img', { name: '30 de 60 mãos para abrir o mapa' })).toBeVisible()
  await cartoes.nth(0).click()
  await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
  await page.goBack()
  await expect(nomeDaPagina(page)).toHaveText('Todos os spots')
  await cartoes.nth(1).click()
  await page.getByRole('link', { name: 'Todos os spots' }).click()
  await expect(nomeDaPagina(page)).toHaveText('Todos os spots')
})

test('desafios em dificuldades diferentes: a barra diz qual é qual; com uma só, não há letra', async ({ page }) => {
  await comHistorico(page, [
    sessaoJogada({ id: 'hard', spot: BTN, haDias: 3 }),
    { ...sessaoJogada({ id: 'insane', spot: BTN, haDias: 2 }), n: 1 },
    sessaoJogada({ id: 'sb', spot: SB, haDias: 1 }),
  ])
  await page.goto(`/#/evolucao/${BTN}`)
  await expect(pagina(page, nomeDe(BTN)).locator('.acertos i')).toHaveText(['H', 'I'])
  await expect(pagina(page, nomeDe(SB)).locator('.acertos i')).toHaveText([''])
})

test('estudo com o range aberto não aparece na Evolução; sem olhar, conta como o desafio', async ({ page }) => {
  await comHistorico(page, [
    sessaoJogada({ id: 'e', spot: BTN, modo: 'estudo', joga: foldaTudo, rangeAberto: true }),
    sessaoJogada({ id: 'f', spot: VS_UTG, modo: 'estudo' }),
  ])
  await page.goto('/#/evolucao')
  await expect(pagina(page, 'Todos os spots').locator('.acertos li')).toHaveCount(1)
  await expect(pagina(page, nomeDe(VS_UTG)).locator('.acertos li')).toHaveText(['100%'])
  await expect(pagina(page, nomeDe(BTN))).toContainText('Nenhum treino neste spot ainda.')
})

test('período: um desafio de 20 dias atrás some em "7 dias" e volta em "Tudo"', async ({ page }) => {
  await comHistorico(page, [sessaoJogada({ id: 'v', spot: BTN, haDias: 20 })])
  await page.goto('/#/evolucao')
  const todos = pagina(page, 'Todos os spots')
  const escolher = async (nome: string) => {
    await page.getByRole('button', { name: /^Período/ }).click()
    await page.getByRole('radio', { name: nome }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect(todos.locator('.acertos li')).toHaveCount(1)
  await escolher('7 dias')
  await expect(todos).toContainText('Nenhum treino nos últimos 7 dias.')
  await escolher('Tudo')
  await expect(todos.locator('.acertos li')).toHaveCount(1)
})

test.describe('com pouca coisa para mostrar', () => {
  test('pagou as mãos de 3bet num desafio contra o UTG: Preguiça, e a mira desce em todas as telas', async ({ page }) => {
    const pagaTudo = sessaoJogada({ id: 'u', spot: VS_UTG, joga: (certa) => (certa === 'raise' ? 'call' : certa) })
    await comHistorico(page, [pagaTudo])
    await page.goto(`/#/evolucao/${VS_UTG}`)
    const vsUtg = pagina(page, nomeDe(VS_UTG))
    await expect(vsUtg).toContainText('Você paga onde o range aumenta.')
    await expect(pagina(page, 'Todos os spots')).toContainText('BTN vs UTG: passive.')
    expect(Number(await vsUtg.locator('.mira .voce').getAttribute('cy'))).toBeGreaterThan(200)
    await page.goto('/#/relatorio/u')
    await expect(page.locator('.leitura-do-jogador')).toContainText('Preguiça')
    await expect(page.getByRole('heading', { name: 'Faltou raise' })).toBeVisible()
    await page.goto('/#/livre')
    await page.getByRole('button', { name: nomeDe(VS_UTG), exact: true }).click()
    await expect(page.getByText('Você paga onde o range aumenta.')).toBeVisible()
  })
  test('desafio encerrado com 5 mãos: poucas mãos, sem veredito, e fora do acerto por treino', async ({ page }) => {
    await comHistorico(page, [sessaoJogada({ id: 'p', spot: BTN, maos: 5, joga: foldaTudo })])
    await page.goto(`/#/evolucao/${BTN}`)
    const btn = pagina(page, nomeDe(BTN))
    await expect(btn).toContainText('Ainda são poucas mãos')
    await expect(btn.locator('svg.mira')).toHaveCount(0)
    await expect(btn).toContainText('Só entra treino com 20 mãos ou mais.')
  })
  test('desafio sem erro: 30/30, Tubarão, sem "Estudar os erros", e sem leak na Evolução', async ({ page }) => {
    await comHistorico(page, [sessaoJogada({ id: 's', spot: BTN })])
    await page.goto('/#/relatorio/s')
    await expect(page.getByRole('group', { name: '30 de 30 acertos' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Colado no range' })).toBeVisible()
    await expect(page.locator('.grosseiro, .marginal')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Estudar os erros' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Treinar de novo' })).toBeInViewport({ ratio: 1 })
    await page.goto(`/#/evolucao/${BTN}`)
    await expect(pagina(page, nomeDe(BTN))).toContainText('Nenhum leak.')
  })
})

test('exportar e importar num navegador limpo', async ({ page, browser }) => {
  await comHistorico(page, HISTORICO)
  await page.goto('/#/ajustes')
  const espera = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar' }).click()
  const arquivo = await readFile(await (await espera).path())

  const limpo = await browser.newContext({ baseURL: 'http://localhost:4173', viewport: { width: 360, height: 740 } })
  const outra = await limpo.newPage()
  await outra.goto('/#/evolucao')
  await expect(pagina(outra, 'Todos os spots')).toContainText('Nenhum treino ainda.')
  await outra.getByRole('link', { name: 'Ajustes' }).click()
  const importar = (name: string, buffer: Buffer) =>
    outra.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer })
  await importar('progresso.json', arquivo)
  await expect(outra.getByRole('status')).toContainText('5 sessões')
  await outra.getByRole('link', { name: 'Evolução' }).click()
  await expect(pagina(outra, 'Todos os spots').locator('.acertos li')).toHaveCount(5)
  await outra.getByRole('link', { name: 'Ajustes' }).click()
  await importar('x.json', Buffer.from('oi'))
  await expect(outra.getByRole('status')).toContainText('não é um arquivo de progresso')
  await limpo.close()
})

test('jogar e recarregar no meio do desafio: as mãos já jogadas contam na Evolução', async ({ page }) => {
  await comPreferencias(page, { modo: 'desafio', spots: [BTN] })
  await page.goto('/?seed=5#/livre')
  await iniciar(page)
  for (let i = 1; i <= 4; i++) {
    await expect(contador(page)).toHaveText(`${i}/30`)
    await page.waitForTimeout(300)
    await page.locator('.botoes .acao').first().click()
  }
  await expect(contador(page)).toHaveText('5/30')
  await page.reload()
  await page.goto(`/#/evolucao/${BTN}`)
  const contas = await pagina(page, nomeDe(BTN)).locator('.balanca small').allTextContents()
  expect(contas.reduce((s, t) => s + Number(t.split(' de ')[1]), 0)).toBe(4)
})

test.describe('computador (1440x840)', () => {
  test.use({ viewport: { width: 1440, height: 840 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  const semRolar = async (page: Page) => {
    const sobras = await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('.rolar')].map((e) => e.scrollHeight - e.clientHeight),
    )
    expect(Math.max(...sobras)).toBeLessThanOrEqual(0)
    await semSobraNaLargura(page)
  }
  test('as quatro páginas e o resultado cabem sem rolar; setas e pontos trocam de spot', async ({ page }) => {
    await comHistorico(page, HISTORICO)
    await page.goto('/#/evolucao')
    await semRolar(page)
    await expect(page.getByRole('button', { name: 'Spot anterior' })).toBeDisabled()
    await page.getByRole('button', { name: 'Próximo spot' }).click()
    await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
    await page.getByRole('button', { name: nomeDe(SB) }).click()
    await expect(nomeDaPagina(page)).toHaveText(nomeDe(SB))
    await expect(page.getByRole('button', { name: 'Próximo spot' })).toBeDisabled()
    // O endereço acompanha: recarregar fica no mesmo spot.
    await expect(page).toHaveURL(new RegExp(`evolucao/${SB}$`))
    await page.reload()
    await expect(nomeDaPagina(page)).toHaveText(nomeDe(SB))
    for (const id of ['a', 'd']) {
      await page.goto(`/#/relatorio/${id}`)
      await expect(page.locator('.moeda')).toBeVisible()
      await semRolar(page)
    }
    // Com mais de 13 mãos para rever, a lista rola; os botões continuam à vista.
    await page.goto('/#/relatorio/e')
    await expect(page.getByRole('button', { name: 'Treinar de novo' })).toBeInViewport({ ratio: 1 })
    await semSobraNaLargura(page)
  })
  test('teclado: as setas andam de mão em mão no mapa', async ({ page }) => {
    await comHistorico(page, HISTORICO)
    await page.goto(`/#/evolucao/${BTN}`)
    const btn = pagina(page, nomeDe(BTN))
    await btn.locator('[data-mao="AA"]').click()
    await page.keyboard.press('ArrowRight')
    await expect(btn.locator('.mapa .sub b')).toHaveText('AKs')
    await page.keyboard.press('ArrowDown')
    await expect(btn.locator('.mapa .sub b')).toHaveText('KK')
    await expect(nomeDaPagina(page)).toHaveText(nomeDe(BTN))
  })
})

test('no mapa, tocar numa mão acende o caminho até onde o range muda; tocar de novo volta ao mapa inteiro', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto(`/#/evolucao/${BTN}`)
  const mapa = pagina(page, nomeDe(BTN)).locator('.mapa')
  await expect(mapa.locator('.errada').first()).toBeVisible()
  expect(await mapa.locator('.errada').count()).toBeGreaterThan(5)
  expect(await mapa.locator('line').count()).toBeGreaterThan(0)
  await mapa.locator('[data-mao="K9s"]').click()
  const caminho = await mapa.locator('.caminho').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).dataset.mao))
  expect(caminho).toContain('K9s')
  expect(caminho.every((m) => m!.startsWith('K') && m!.endsWith('s'))).toBe(true)
  await mapa.locator('[data-mao="K9s"]').click()
  await expect(mapa.locator('.caminho')).toHaveCount(0)
})

test('"Apagar tudo" só apaga depois de digitar delete, e dá para desfazer mesmo recarregando', async ({ page }) => {
  await comHistorico(page, HISTORICO)
  await page.goto('/#/ajustes')
  await page.getByRole('button', { name: 'Apagar tudo' }).click()
  const folha = page.getByRole('dialog', { name: 'Apagar tudo' })
  await expect(folha).toContainText('150 mãos')
  const apagar = folha.getByRole('button', { name: 'Apagar', exact: true })
  await expect(apagar).toBeDisabled()
  await folha.getByRole('textbox').fill('apagar')
  await expect(apagar).toBeDisabled()
  await folha.getByRole('textbox').fill('Delete')
  await apagar.click()
  await expect(folha).toHaveCount(0)
  await expect(page.getByText('Histórico apagado')).toBeVisible()
  await expect.poll(() => sessoesSalvas(page)).toEqual([])
  // Recarrega sem o histórico voltar sozinho, e traz tudo de volta.
  await page.goto('/?r=1#/ajustes')
  await expect(page.getByRole('button', { name: 'Exportar' })).toBeDisabled()
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByText('Histórico apagado')).toHaveCount(0)
  await expect.poll(async () => (await sessoesSalvas(page)).length).toBe(5)
})

test('sem o banco do navegador, o app avisa e continua salvando', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }))
  await comHistorico(page, HISTORICO)
  await page.goto('/#/ajustes')
  await expect(page.getByRole('alert')).toContainText('do jeito antigo')
  await page.goto('/#/livre')
  await iniciar(page)
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('treino-preflop')!).maos.length)).toBe(151)
})

test('reforço: tocar numa família treina só ela, os outros leaks abrem no lugar, e "Um pouco de tudo" são 20 mãos fora do acerto', async ({ page }) => {
  await comPreferencias(page, { avancar: false })
  await comHistorico(page, HISTORICO)
  const folha = page.getByRole('dialog', { name: 'Reforço' })
  const abrir = async () => {
    await page.goto('/')
    await page.getByRole('button', { name: /^Reforço/ }).click()
  }
  await abrir()
  await expect(folha.locator('.leak h3')).toHaveText('Open do BTN: fold demais')
  await semSobraNaLargura(page)
  await folha.locator('.linha-do-reforco').first().click()
  await expect(folha.locator('.leak h3')).toHaveText('BTN vs open do UTG: fold demais')
  await folha.locator('.linha-do-reforco').first().click()
  const familia = folha.locator('.familias button').nth(1)
  const nome = (await familia.locator('b').textContent())!
  await familia.click()
  await expect(contador(page)).toHaveText('1/15')
  await page.waitForTimeout(300)
  await page.locator('.botoes .acao').first().click()
  const salva = (await sessoesSalvas(page)).at(-1)!
  expect([salva.tipo, familiaDaMao(salva.decisoes[0]!.mao)]).toEqual(['reforco', nome])

  await page.getByRole('button', { name: /^Encerrar|^Fechar/ }).first().click()
  await abrir()
  await folha.getByRole('button', { name: /Um pouco de tudo/ }).click()
  await expect(contador(page)).toHaveText('1/20')
})

test('sempre a melhor ação contra o open do UTG: 100% de acerto, e a Frequência mostra menos 3bet que o range', async ({ page }) => {
  await comHistorico(page, Array.from({ length: 9 }, (_, i) => sessaoJogada({ id: `f${i}`, spot: VS_UTG, haDias: 9 - i })))
  await page.goto(`/#/evolucao/${VS_UTG}`)
  const frequencia = page.getByRole('region', { name: 'BTN vs open do UTG' }).locator('.secao', { hasText: 'Frequência de 3bet' })
  await expect(frequencia).toContainText('Você dá menos 3bet que o range')
  const [voce, range] = await frequencia.locator('.raise').evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().width))
  expect(voce!).toBeLessThan(range! * 0.7)
  // No open não há call: não há o que comparar.
  await page.goto(`/#/evolucao/${BTN}`)
  await expect(page.getByRole('region', { name: 'Open do BTN' })).not.toContainText('Frequência')
})

test('quem já sentou na mesa: os bichos que apareceram têm quantas vezes, os outros são silhueta', async ({ page }) => {
  await comHistorico(page, [
    sessaoJogada({ id: 'a', spot: BTN }),
    sessaoJogada({ id: 'b', spot: BTN }),
    sessaoJogada({ id: 'c', spot: BTN, joga: foldaTudo }),
  ])
  await page.goto('/#/evolucao')
  await expect(page.locator('.bichos li')).toHaveCount(8)
  await expect(page.locator('.bichos li:not(.falta-ver)')).toHaveText(['1Avestruz', '2Tubarão'])
  await semSobraNaLargura(page)
})

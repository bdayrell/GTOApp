import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { Decisao } from '../../src/domain/pontuacao.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'
import { VERSAO_DO_ESQUEMA } from '../../src/storage/progresso.ts'
import { SPOTS } from './historico.ts'
import { comPreferencias, iniciar, sessoesSalvas } from './apoio.ts'

/**
 * Os arquivos são o que as versões antigas do app salvaram de verdade: joguei duas sessões em cada uma.
 * Formato 1: o app publicado até dezembro de 2026. Formato 2: a fase 3.
 */
const guardado = (formato: 1 | 2) => {
  const salvo = JSON.parse(readFileSync(new URL(`versoes-antigas/formato-${formato}.json`, import.meta.url), 'utf8'))
  // Os ranges mudaram desde então, e mão de outra versão não aparece nas telas (C7). Aqui o assunto é o formato salvo.
  for (const s of salvo.sessoes) for (const d of s.decisoes) d.versao = SPOTS.find((x) => x.id === d.spot)?.version ?? d.versao
  return JSON.stringify(salvo)
}
const sessoesDe = (formato: 1 | 2): SessaoSalva[] => JSON.parse(guardado(formato)).sessoes
const mao = (d: Decisao) => [d.spot, d.mao, d.acao, d.nota, d.em].join(' ')
const maos = (sessoes: SessaoSalva[]) => sessoes.flatMap((s) => s.decisoes.map(mao)).sort()

/** Um dia depois da última sessão guardada, para os 30 dias da lista não vencerem com o tempo. */
const abrirNoDiaSeguinte = async (page: Page) =>
  page.clock.setFixedTime(sessoesDe(2).at(-1)!.inicio + 86_400_000)

/** A lista de Spots mostra os desafios e o acerto que saem destas sessões. */
async function conferirNaTela(page: Page, sessoes: SessaoSalva[]) {
  await page.goto('/#/spots')
  for (const spot of SPOTS) {
    const jogos = sessoes.map((s) => s.decisoes.filter((d) => d.spot === spot.id)).filter((ds) => ds.length > 0)
    const todas = jogos.flat()
    const certas = todas.filter((d) => d.nota !== 'erro').length
    const item = page.locator('.item-spot', { hasText: spot.name })
    if (jogos.length === 0) {
      await expect(item).toContainText('Sem desafio em 30 dias')
      continue
    }
    await expect(item).toContainText(`${jogos.length} desafio${jogos.length === 1 ? '' : 's'} em 30 dias`)
    await expect(item).toContainText(`${Math.round((certas / todas.length) * 100)}%`)
  }
}

for (const formato of [1, 2] as const) {
  test(`progresso salvo no aparelho no formato ${formato}: tudo continua lá, e jogar mais só acrescenta`, async ({ page }) => {
    const antigas = sessoesDe(formato)
    expect(maos(antigas)).toHaveLength(36)
    await abrirNoDiaSeguinte(page)
    await page.addInitScript((texto) => {
      if (!localStorage.getItem('treino-preflop')) localStorage.setItem('treino-preflop', texto)
    }, guardado(formato))

    // O endereço que ficou nos favoritos abre a Evolução, com o desafio antigo.
    await page.goto('/#/progresso')
    await expect(page).toHaveURL(/#\/evolucao$/)
    await expect(page.getByRole('region', { name: 'Todos os spots' })).toContainText('Sua mira')
    await conferirNaTela(page, antigas)

    // Uma mão nova grava no formato de hoje, com todas as antigas junto.
    await page.goto('/')
    await iniciar(page)
    // Nos primeiros instantes a mesa ignora toques, para um toque duplo não responder.
    await page.waitForTimeout(300)
    await page.locator('.acao').first().click()
    await expect.poll(async () => (await sessoesSalvas(page)).length).toBe(3)
    const agora = await sessoesSalvas(page)
    expect(maos(agora)).toHaveLength(37)
    expect(maos(agora)).toEqual(expect.arrayContaining(maos(antigas)))
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('treino-preflop')!).schemaVersion)).toBe(VERSAO_DO_ESQUEMA)
    expect(await page.evaluate(() => localStorage.getItem('treino-preflop:ilegivel'))).toBeNull()
  })

  test(`importar em Ajustes um backup do formato ${formato}: soma com o que já existe, sem duplicar`, async ({ page }) => {
    const existente = sessoesDe(formato === 1 ? 2 : 1)
    const doBackup = sessoesDe(formato)
    await abrirNoDiaSeguinte(page)
    await page.addInitScript((texto) => {
      if (!localStorage.getItem('treino-preflop')) localStorage.setItem('treino-preflop', texto)
    }, guardado(formato === 1 ? 2 : 1))
    await page.goto('/#/ajustes')
    for (let vez = 1; vez <= 2; vez++) {
      await page.locator('input[type=file]').setInputFiles({
        name: 'backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(guardado(formato)),
      })
      await expect(page.getByRole('status')).toContainText('Importado: 2 sessões')
      const agora = await sessoesSalvas(page)
      expect(maos(agora)).toEqual(maos([...existente, ...doBackup]))
      expect(agora.every((s) => s.modo === 'desafio')).toBe(true)
    }
    await conferirNaTela(page, [...existente, ...doBackup])
  })
}

test('desafio antigo num spot que saiu do app (BB vs UTG): o resultado abre com o placar, sem as mãos para rever dele', async ({ page }) => {
  const antigas = sessoesDe(1)
  const noBB = antigas[0]!.decisoes.filter((d) => d.spot.startsWith('bb-vs-utg'))
  expect(noBB.filter((d) => d.nota === 'erro').length).toBeGreaterThan(0)
  expect(SPOTS.some((s) => s.id === noBB[0]!.spot)).toBe(false)
  await abrirNoDiaSeguinte(page)
  await page.addInitScript((texto) => localStorage.setItem('treino-preflop', texto), JSON.stringify({ ...JSON.parse(guardado(1)), sessoes: [
    { ...antigas[0]!, id: 'misto' },
    { ...antigas[0]!, id: 'so-bb', decisoes: noBB },
  ] }))
  const erraveis = antigas[0]!.decisoes.filter((d) => d.nota === 'erro' && d.spot !== noBB[0]!.spot)
  await page.goto('/#/relatorio/misto')
  await expect(page.locator('.resultado h1')).toContainText('2 spots')
  await expect(page.locator('.rever .grosseiro, .rever .marginal')).toHaveCount(new Set(erraveis.map((d) => d.spot + d.mao)).size)
  await page.goto('/#/relatorio/so-bb')
  await expect(page.locator('.resultado h1')).toContainText('spot que saiu do app')
  await expect(page.locator('.rever')).toHaveCount(0)
})

test('preferências salvas pela fase 3, com opções que não existem mais, não atrapalham abrir o app', async ({ page }) => {
  await comPreferencias(page, {
    spots: null, tipo: 'facil', n: 2, total: 0, correcao: 'mao', avancar: false, rangeAberto: false,
  } as Parameters<typeof comPreferencias>[1])
  await page.goto('/')
  await iniciar(page)
})

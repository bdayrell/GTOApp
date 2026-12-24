import { expect, type Page } from '@playwright/test'
import type { Preferencias } from '../../src/storage/preferencias.ts'
import type { SessaoSalva } from '../../src/domain/progresso.ts'

/** Abre o app como quem já escolheu estas preferências antes. Recarregar não desfaz o que o teste mudar. */
export async function comPreferencias(page: Page, prefs: Partial<Preferencias>) {
  await page.addInitScript((texto) => {
    if (!localStorage.getItem('treino-preflop:preferencias')) localStorage.setItem('treino-preflop:preferencias', texto)
  }, JSON.stringify(prefs))
}

export const iniciar = (page: Page) => page.getByRole('button', { name: 'Iniciar' }).click()

export const sessoesSalvas = (page: Page): Promise<SessaoSalva[]> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('treino-preflop') ?? '{"sessoes":[]}').sessoes)

export const semSobraNaLargura = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

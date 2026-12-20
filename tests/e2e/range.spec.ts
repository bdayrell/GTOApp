import { expect, test } from '@playwright/test'

test('abrir o range do BB vs UTG: grade 13x13 cabe em 360px e tocar numa mão mostra as frequências', async ({ page }) => {
  await page.goto('/#/spot/bb-vs-utg-2.5x-100bb')
  await expect(page.locator('.celula')).toHaveCount(169)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await page.locator('[data-mao="AKs"]').click()
  await expect(page.locator('.detalhe')).toContainText(/AKs.*%/)
  await page.screenshot({ path: 'test-results/range.png' })
})

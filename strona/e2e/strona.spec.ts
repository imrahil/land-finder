import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByTestId('ranking-table')).toBeVisible()
})

test('podsumowanie pokazuje budżet, najlepsze miejscowości w budżecie i obu faworytów', async ({ page }) => {
  await expect(page.getByTestId('budget')).toContainText('100 zł/m²')
  await expect(page.getByTestId('summary-in-budget').getByTestId('budget-badge').first()).toContainText('mieści się')

  const favourites = page.getByTestId('summary-favourites')

  await expect(favourites).toContainText('Strzelce Górne')
  await expect(favourites).toContainText('Smerzyn')
})

test('filtr „W budżecie” zostawia w rankingu tylko miejscowości w budżecie', async ({ page }) => {
  const rows = page.getByTestId('ranking-row')
  const all = await rows.count()

  await page.locator('#ranking').getByRole('radio', { name: /^W budżecie\s*\d/ }).click()
  await expect.poll(() => rows.count()).toBeLessThan(all)

  const budgets = await page.getByTestId('budget-cell').allInnerTexts()

  expect(budgets.length).toBeGreaterThan(0)
  expect(budgets.every((text) => text.trim() === 'mieści się')).toBe(true)
})

test('wyszukiwanie i sortowanie rankingu', async ({ page }) => {
  await page.getByPlaceholder('np. Smerzyn').fill('gorne')
  await expect(page.getByTestId('ranking-row')).toHaveCount(1)
  await expect(page.getByTestId('ranking-row')).toContainText('Strzelce Górne')

  await page.getByPlaceholder('np. Smerzyn').fill('')
  await page.getByTestId('ranking-table').getByRole('button', { name: 'Cena', exact: true }).click()

  const prices = await page.getByTestId('ranking-row').evaluateAll((rows) => rows.map((row) => Number.parseFloat(row.children[4].textContent ?? '')))

  expect(prices).toEqual([...prices].sort((a, b) => a - b))
})

test('wybór miejscowości w rankingu pokazuje ją na mapie', async ({ page }) => {
  await page.getByTestId('ranking-row').filter({ hasText: 'Smerzyn' }).first().click()
  await expect(page.locator('.leaflet-popup-content')).toContainText('Smerzyn')
  await expect(page.locator('.leaflet-popup-content')).toContainText('mieści się w budżecie')
})

test('spis treści raportu prowadzi do rozdziału o faworytach', async ({ page }) => {
  await page.getByTestId('report-toc').getByRole('link', { name: 'Strzelce Górne kontra Smerzyn' }).click()
  await expect(page).toHaveURL(/#strzelce-gorne-kontra-smerzyn$/)
  await expect(page.locator('#strzelce-gorne-kontra-smerzyn')).toBeInViewport()
})

test('pliki danych można pobrać', async ({ page, request }) => {
  const href = await page.getByTestId('data-files').getByRole('link', { name: /ranking\.csv/ }).getAttribute('href')
  const response = await request.get(href ?? '')

  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('miejsce_w_rankingu')
})

test('oferty pokazują cenę za m² i filtr budżetu działa także na nie', async ({ page }) => {
  const offers = page.getByTestId('offer-row')
  const all = await offers.count()

  expect(all).toBeGreaterThan(0)
  await expect(page.getByTestId('offers-table')).toContainText('zł/m²')

  await page.locator('#oferty').getByRole('radio', { name: /^W budżecie\s*\d/ }).click()
  await expect.poll(() => offers.count()).toBeLessThan(all)

  const budgets = await page.getByTestId('offer-budget').allInnerTexts()

  expect(budgets.every((text) => text.trim() === 'mieści się')).toBe(true)
})

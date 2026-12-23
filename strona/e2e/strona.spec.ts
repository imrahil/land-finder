import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByTestId('summary-favourites')).toBeVisible()
})

test('podsumowanie pokazuje budżet, najlepsze miejscowości w budżecie i obu faworytów', async ({ page }) => {
  await expect(page.getByTestId('budget')).toContainText('100 zł/m²')
  await expect(page.getByTestId('summary-in-budget').getByTestId('budget-badge').first()).toContainText('mieści się')

  const favourites = page.getByTestId('summary-favourites')

  await expect(favourites).toContainText('Strzelce Górne')
  await expect(favourites).toContainText('Smerzyn')
})

test('kropka na mapie startowej otwiera miejscowość na podstronie mapy', async ({ page }) => {
  // Favourites are drawn last, on top of the others.
  await page.getByTestId('hero-dot').last().click()
  await expect(page).toHaveURL(/#\/mapa$/)
  await expect(page.locator('.leaflet-popup-content')).toContainText(/Smerzyn|Strzelce Górne/)
})

test('podstrony mają własne adresy, a stare linki dalej działają', async ({ page }) => {
  await page.getByRole('link', { name: 'Oferty', exact: true }).click()
  await expect(page).toHaveURL(/#\/oferty$/)
  await expect(page.getByTestId('offers-table')).toBeVisible()
  await expect(page.getByTestId('ranking-table')).toHaveCount(0)

  await page.goto('./#ranking')
  await expect(page.getByTestId('ranking-table')).toBeVisible()

  await page.goto('./#zrodla')
  await expect(page.getByTestId('report')).toBeVisible()
  await expect(page.locator('#zrodla')).toBeInViewport()
})

test('filtr „W budżecie” zostawia w rankingu tylko miejscowości w budżecie', async ({ page }) => {
  await page.goto('./#/ranking')
  await expect(page.getByTestId('ranking-table')).toBeVisible()

  const rows = page.getByTestId('ranking-row')
  const all = await rows.count()

  await page.locator('#ranking').getByRole('radio', { name: /^W budżecie\s*\d/ }).click()
  await expect.poll(() => rows.count()).toBeLessThan(all)

  const budgets = await page.getByTestId('budget-cell').allInnerTexts()

  expect(budgets.length).toBeGreaterThan(0)
  expect(budgets.every((text) => text.trim() === 'mieści się')).toBe(true)
})

test('wyszukiwanie i sortowanie rankingu', async ({ page }) => {
  await page.goto('./#/ranking')
  await page.getByPlaceholder('np. Smerzyn').fill('gorne')
  await expect(page.getByTestId('ranking-row')).toHaveCount(1)
  await expect(page.getByTestId('ranking-row')).toContainText('Strzelce Górne')

  await page.getByPlaceholder('np. Smerzyn').fill('')
  await page.getByTestId('ranking-table').getByRole('button', { name: 'Cena', exact: true }).click()

  const prices = await page.getByTestId('ranking-row').evaluateAll((rows) => rows.map((row) => Number.parseFloat(row.children[4].textContent ?? '')))

  expect(prices).toEqual([...prices].sort((a, b) => a - b))
})

test('wybór miejscowości w rankingu otwiera podstronę mapy z dymkiem', async ({ page }) => {
  await page.goto('./#/ranking')
  await page.getByTestId('ranking-row').filter({ hasText: 'Smerzyn' }).first().click()
  await expect(page).toHaveURL(/#\/mapa$/)
  await expect(page.locator('.leaflet-popup-content')).toContainText('Smerzyn')
  await expect(page.locator('.leaflet-popup-content')).toContainText('mieści się w budżecie')
})

test('spis treści raportu prowadzi do rozdziału o faworytach', async ({ page }) => {
  await page.goto('./#/raport')
  await page.getByTestId('report-toc').getByRole('link', { name: 'Strzelce Górne kontra Smerzyn' }).click()
  await expect(page).toHaveURL(/#\/raport\/strzelce-gorne-kontra-smerzyn$/)
  await expect(page.locator('#strzelce-gorne-kontra-smerzyn')).toBeInViewport()
})

test('pliki danych można pobrać', async ({ page, request }) => {
  await page.goto('./#/dane')

  const href = await page.getByTestId('data-files').getByRole('link', { name: /ranking\.csv/ }).getAttribute('href')
  const response = await request.get(href ?? '')

  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('miejsce_w_rankingu')
})

test('oferty pokazują cenę za m² i filtr budżetu działa także na nie', async ({ page }) => {
  await page.goto('./#/oferty')

  const offers = page.getByTestId('offer-row')
  const all = await offers.count()

  expect(all).toBeGreaterThan(0)
  await expect(page.getByTestId('offers-table')).toContainText('zł/m²')

  await page.locator('#oferty').getByRole('radio', { name: /^W budżecie\s*\d/ }).click()
  await expect.poll(() => offers.count()).toBeLessThan(all)

  const budgets = await page.getByTestId('offer-budget').allInnerTexts()

  expect(budgets.every((text) => text.trim() === 'mieści się')).toBe(true)
})

test.describe('telefon', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('ranking i oferty jako karty, nawigacja na dole, bez przewijania w bok', async ({ page }) => {
    await page.goto('./#/ranking')
    await expect(page.getByTestId('ranking-card').first()).toBeVisible()
    await expect(page.getByTestId('ranking-table')).toBeHidden()
    await expect(page.getByTestId('bottom-nav')).toBeVisible()

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

    expect(sideways).toBeLessThanOrEqual(1)

    await page.getByTestId('bottom-nav').getByRole('link', { name: 'Oferty' }).click()
    await expect(page).toHaveURL(/#\/oferty$/)
    await expect(page.getByTestId('offer-card').first()).toBeVisible()
    await expect(page.getByTestId('offers-table')).toBeHidden()

    await page.getByTestId('bottom-nav').getByRole('link', { name: 'Mapa' }).click()
    await expect(page.getByTestId('map')).toBeVisible()
  })

  test('żadna podstrona nie przewija się w bok', async ({ page }) => {
    for (const [hash, id] of [['', 'podsumowanie'], ['mapa', 'mapa'], ['ranking', 'ranking'], ['oferty', 'oferty'], ['raport', 'raport'], ['dane', 'dane']]) {
      await page.goto(`./#/${hash}`)
      await expect(page.locator(`section#${id}`)).toBeVisible()

      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

      expect(sideways, id).toBeLessThanOrEqual(1)
    }
  })
})

import { describe, expect, it } from 'vitest'
import offersCsv from '../../../dane/oferty.csv?raw'
import parametersJson from '../../../dane/parametry.json?raw'
import rankingCsv from '../../../dane/ranking.csv?raw'
import reportMarkdown from '../../../RAPORT.md?raw'
import { parseCsvRecords } from './csv'
import { parseOffers } from './offers'
import { toPlace } from './places'
import { extractSection, renderMarkdown } from './report'
import type { Params } from '../types'

// The real files from the repository root, so a change in what skrypty/03_ocena.py writes
// (or in RAPORT.md) breaks the tests rather than the published site.
const images = Object.keys(import.meta.glob('../../../ilustracje/*.{jpg,png}')).map((path) => path.replace('../../../', ''))
const params = JSON.parse(parametersJson) as Params
const places = parseCsvRecords(rankingCsv).map(toPlace)
const ranked = places.filter((place) => place.ranked)

describe('dane/ranking.csv', () => {
  it('parses every row', () => {
    expect(places.length).toBeGreaterThan(100)
    expect(new Set(places.map((place) => place.key)).size).toBe(places.length)
  })

  it('numbers the ranking 1..n without gaps', () => {
    expect(ranked.map((place) => place.rank).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(ranked.map((_, i) => i + 1))
  })

  it('labels prices with the budget thresholds from parametry.json', () => {
    for (const place of places) {
      const expected = place.price <= params.miesci_sie_do_zl_m2
        ? 'mieści się'
        : place.price <= params.na_granicy_do_zl_m2 ? 'na granicy' : 'ponad budżet'

      expect(place.budget, place.name).toBe(expected)
    }
  })

  it('ranks exactly the ranked places that fit the budget', () => {
    const fits = ranked.filter((place) => place.budget === 'mieści się')

    expect(fits.map((place) => place.budgetRank).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(fits.map((_, i) => i + 1))
    expect(places.filter((place) => place.budgetRank != null)).toHaveLength(fits.length)
  })

  it('has both favourites, spelled as in CLAUDE.md', () => {
    expect(params.ulubione).toEqual(expect.arrayContaining(['Strzelce Górne', 'Smerzyn']))

    for (const name of params.ulubione) {
      expect(places.some((place) => place.name === name), name).toBe(true)
    }
  })
})

describe('dane/oferty.csv', () => {
  const offers = parseOffers(offersCsv, params, places)

  it('parses every offer and finds its village in the ranking', () => {
    expect(offers.length).toBeGreaterThan(0)

    for (const offer of offers) {
      expect(offer.place, `${offer.village} (${offer.gmina})`).not.toBeNull()
    }
  })

  it('has a check date, a planning basis from the fixed list and links that open', () => {
    for (const offer of offers) {
      expect(offer.checked, offer.url).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(['MPZP', 'WZ', 'pozwolenie na budowę', 'brak', 'brak informacji'], offer.url).toContain(offer.planning)
      expect(['portal', 'wyszukiwarka'], offer.url).toContain(offer.source)
      expect(['biuro', 'właściciel', 'nie ustalono'], offer.url).toContain(offer.seller)
      expect(offer.url).toMatch(/^https:\/\//)

      if (offer.agencyUrl) {
        expect(offer.agencyUrl).toMatch(/^https:\/\//)
      }
    }

    expect(new Set(offers.map((offer) => offer.url)).size).toBe(offers.length)
  })
})

describe('RAPORT.md', () => {
  const report = reportMarkdown

  it('has the summary section the home page shows', () => {
    expect(extractSection(report, 'W skrócie')).toMatch(/budżet/)
  })

  it('only shows images that are in ilustracje/ (the site copies them from there)', () => {
    const shown = [...reportMarkdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((match) => match[1])

    expect(shown.length).toBeGreaterThan(0)

    for (const path of shown) {
      expect(images, path).toContain(path)
    }
  })

  it('has a table of contents with the favourites comparison and the sources', () => {
    const ids = renderMarkdown(report).toc.map((entry) => entry.id)

    expect(ids).toContain('strzelce-gorne-kontra-smerzyn')
    expect(ids).toContain('zrodla')
  })
})

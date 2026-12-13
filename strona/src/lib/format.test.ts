import { describe, expect, it } from 'vitest'
import { planningBadge, scoreColor, scoreTextColor } from './colors'
import { budgetText, formatBytes, formatDate, formatMinutes, formatPct, formatPrice, formatZloty } from './format'
import { popupHtml } from './popup'
import type { Place } from '../types'

const NBSP = '\u00a0'

const smerzyn: Place = {
  key: 'Łabiszyn|Smerzyn',
  rank: 14,
  gmina: 'Łabiszyn',
  name: 'Smerzyn',
  type: 'miejscowość',
  ranked: true,
  addresses: 74,
  score: 81,
  scores: { price: 90, noise: 100, water: 100, commute: 36, other: 100 },
  surroundings: 91,
  price: 105,
  priceSource: 'miejscowość',
  budget: 'mieści się',
  budgetDiffPct: 5,
  budgetRank: 8,
  minToCentre: 36,
  minToAirport: 28,
  generalPlan: 'brak - w przygotowaniu',
  planningNote: '',
  notes: 'Jezioro <300 m> i las.',
  lat: 52.93,
  lon: 17.93,
}

describe('format', () => {
  it('formats prices, percentages and minutes the Polish way', () => {
    expect(formatPrice(105)).toBe(`105${NBSP}zł/m²`)
    expect(formatPct(75)).toBe(`+75${NBSP}%`)
    expect(formatPct(-5)).toBe(`−5${NBSP}%`)
    expect(formatPct(0)).toBe(`±0${NBSP}%`)
    expect(formatMinutes(26.5)).toBe(`26,5${NBSP}min`)
    expect(formatMinutes(null)).toBe('–')
  })

  it('formats amounts and dates', () => {
    expect(formatZloty(75000)).toBe(`75${NBSP}000${NBSP}zł`)
    expect(formatDate('2026-12-13')).toBe('13 grudnia 2026')
  })

  it('formats file sizes', () => {
    expect(formatBytes(512)).toBe(`512${NBSP}B`)
    expect(formatBytes(65_536)).toBe(`64${NBSP}KB`)
    expect(formatBytes(1_500_000)).toBe(`1,4${NBSP}MB`)
  })

  it('describes the price against the budget', () => {
    expect(budgetText(smerzyn)).toBe(`mieści się w budżecie (+5${NBSP}%)`)
    expect(budgetText({ ...smerzyn, budget: 'ponad budżet', budgetDiffPct: 75 })).toBe(`ponad budżet (+75${NBSP}%)`)
  })

})

describe('colors', () => {
  it('uses the same score thresholds as the GitHub map', () => {
    expect([87, 82, 81, 78, 77, 74, 73, 70, 69].map(scoreColor)).toEqual([
      '#1a9850', '#1a9850', '#91cf60', '#91cf60', '#fee08b', '#fee08b', '#fc8d59', '#fc8d59', '#d73027',
    ])
  })

  it('puts white text on the dark ends of the scale', () => {
    expect(scoreTextColor(87)).toBe('#ffffff')
    expect(scoreTextColor(76)).toBe('#1f2937')
    expect(scoreTextColor(65)).toBe('#ffffff')
  })

  it('gives every planning basis its own badge, with unknown values in grey', () => {
    const badges = ['pozwolenie na budowę', 'MPZP', 'WZ', 'brak', 'brak informacji'].map(planningBadge)

    expect(new Set(badges).size).toBe(5)
    expect(planningBadge('pozwolenie na budowę')).toContain('emerald')
    expect(planningBadge('brak')).toContain('rose')
    expect(planningBadge('coś innego')).toBe(planningBadge('brak informacji'))
  })
})

describe('popupHtml', () => {
  it('shows the rank, price, commute and escaped notes', () => {
    const html = popupHtml(smerzyn, true, 111)

    expect(html).toContain('Smerzyn')
    expect(html).toContain('★')
    expect(html).toContain('Miejsce w rankingu: <b>14</b> z 111 (8. w budżecie)')
    expect(html).toContain(`ok. 105${NBSP}zł/m², mieści się w budżecie`)
    expect(html).toContain(`36${NBSP}min do centrum, 28${NBSP}min na lotnisko`)
    expect(html).toContain('Jezioro &lt;300 m&gt; i las.')
  })

  it('names the type of a place outside the ranking', () => {
    const html = popupHtml({ ...smerzyn, rank: null, budgetRank: null, type: 'przysiółek (poza rankingiem)' }, false, 111)

    expect(html).toContain('przysiółek (poza rankingiem)')
    expect(html).not.toContain('★')
  })
})

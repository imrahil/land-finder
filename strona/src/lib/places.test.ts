import { describe, expect, it } from 'vitest'
import { filterPlaces, foldText, gminas, matchesBudget, sortPlaces, summarize, toNumber, toPlace } from './places'
import type { BudgetStatus, Place } from '../types'

function row(overrides: Record<string, string>): Record<string, string> {
  return {
    miejsce_w_rankingu: '14',
    gmina: 'Łabiszyn',
    miejscowosc: 'Smerzyn',
    typ: 'miejscowość',
    adresy: '74',
    ocena_laczna: '81',
    ocena_cena: '90',
    ocena_halas: '100',
    ocena_woda_teren: '100',
    ocena_dojazd: '36',
    ocena_inne: '100',
    atut_otoczenie: '91.0',
    cena_zl_m2: '105',
    cena_zrodlo: 'miejscowość',
    budzet: 'mieści się',
    cena_vs_budzet_proc: '5',
    miejsce_w_budzecie: '8',
    min_do_centrum: '36.0',
    min_do_lotniska: '28.0',
    plan_ogolny: 'brak - w przygotowaniu',
    uwaga_planistyczna: 'nowe WZ obecnie niemożliwe',
    uwagi: 'Jezioro i las.',
    lat: '52.93',
    lon: '17.93',
    ...overrides,
  }
}

function place(name: string, gmina: string, budget: BudgetStatus, rank: number | null, extra: Partial<Place> = {}): Place {
  return {
    ...toPlace(row({ miejscowosc: name, gmina, budzet: budget, miejsce_w_rankingu: rank == null ? '' : String(rank) })),
    ranked: rank != null,
    budgetRank: null,
    ...extra,
  }
}

describe('toNumber', () => {
  it('reads integers and floats, and treats empty fields as missing', () => {
    expect(toNumber('14')).toBe(14)
    expect(toNumber('36.0')).toBe(36)
    expect(toNumber('')).toBeNull()
    expect(toNumber(undefined)).toBeNull()
    expect(toNumber('abc')).toBeNull()
  })
})

describe('toPlace', () => {
  it('converts a ranking.csv row', () => {
    const smerzyn = toPlace(row({}))

    expect(smerzyn.key).toBe('Łabiszyn|Smerzyn')
    expect(smerzyn.rank).toBe(14)
    expect(smerzyn.ranked).toBe(true)
    expect(smerzyn.price).toBe(105)
    expect(smerzyn.budget).toBe('mieści się')
    expect(smerzyn.budgetRank).toBe(8)
    expect(smerzyn.scores).toEqual({ price: 90, noise: 100, water: 100, commute: 36, other: 100 })
    expect(smerzyn.minToCentre).toBe(36)
  })

  it('keeps places outside the ranking without a rank', () => {
    const district = toPlace(row({ miejsce_w_rankingu: '', typ: 'dzielnica miasta (odniesienie)', miejsce_w_budzecie: '' }))

    expect(district.rank).toBeNull()
    expect(district.ranked).toBe(false)
    expect(district.budgetRank).toBeNull()
  })

  it('refuses a row with an unknown budget label or a missing number', () => {
    expect(() => toPlace(row({ budzet: 'tanio' }))).toThrow(/budzet/)
    expect(() => toPlace(row({ cena_zl_m2: '' }))).toThrow(/cena_zl_m2/)
  })
})

describe('filters', () => {
  const places = [
    place('Dziemionna', 'Nowa Wieś Wielka', 'mieści się', 2),
    place('Olimpin', 'Nowa Wieś Wielka', 'na granicy', 1),
    place('Strzelce Górne', 'Dobrcz', 'ponad budżet', 51),
    place('Fordon', 'Bydgoszcz (dzielnica)', 'ponad budżet', null),
  ]

  it('matches the budget filter', () => {
    expect(places.filter((p) => matchesBudget(p, 'fits')).map((p) => p.name)).toEqual(['Dziemionna'])
    expect(places.filter((p) => matchesBudget(p, 'upToBorderline')).map((p) => p.name)).toEqual(['Dziemionna', 'Olimpin'])
    expect(places.filter((p) => matchesBudget(p, 'all'))).toHaveLength(4)
  })

  it('filters by gmina and by text, ignoring case and Polish letters', () => {
    const base = { budget: 'all' as const, gmina: '', query: '', showUnranked: false }

    expect(filterPlaces(places, base).map((p) => p.name)).toEqual(['Dziemionna', 'Olimpin', 'Strzelce Górne'])
    expect(filterPlaces(places, { ...base, showUnranked: true })).toHaveLength(4)
    expect(filterPlaces(places, { ...base, gmina: 'Dobrcz' }).map((p) => p.name)).toEqual(['Strzelce Górne'])
    expect(filterPlaces(places, { ...base, query: 'gorne' }).map((p) => p.name)).toEqual(['Strzelce Górne'])
    expect(filterPlaces(places, { ...base, query: 'wies wielka' })).toHaveLength(2)
  })

  it('folds Polish letters', () => {
    expect(foldText('Łabiszyn ŻÓŁĆ')).toBe('labiszyn zolc')
  })

  it('lists the gminas of ranked places alphabetically, Polish style', () => {
    expect(gminas(places)).toEqual(['Dobrcz', 'Nowa Wieś Wielka'])
  })
})

describe('sortPlaces', () => {
  const places = [
    place('B', 'G', 'mieści się', 2, { score: 80, price: 100 }),
    place('C', 'G', 'mieści się', null, { score: 90, price: 90 }),
    place('A', 'G', 'mieści się', 1, { score: 85, price: 120 }),
  ]

  it('sorts numbers both ways and puts places without a value last', () => {
    expect(sortPlaces(places, 'rank', false).map((p) => p.name)).toEqual(['A', 'B', 'C'])
    expect(sortPlaces(places, 'rank', true).map((p) => p.name)).toEqual(['B', 'A', 'C'])
    expect(sortPlaces(places, 'score', true).map((p) => p.name)).toEqual(['C', 'A', 'B'])
    expect(sortPlaces(places, 'price', false).map((p) => p.name)).toEqual(['C', 'B', 'A'])
  })

  it('sorts names with Polish collation', () => {
    const named = ['Łochowo', 'Lisi Ogon', 'Ostromecko', 'Ślesin', 'Smerzyn'].map((name) => place(name, 'G', 'mieści się', 1))

    expect(sortPlaces(named, 'name', false).map((p) => p.name)).toEqual(['Lisi Ogon', 'Łochowo', 'Ostromecko', 'Smerzyn', 'Ślesin'])
  })
})

describe('summarize', () => {
  it('picks the best places in budget, the best borderline ones and the favourites', () => {
    const places = [
      place('Olimpin', 'NWW', 'na granicy', 1),
      place('Dziemionna', 'NWW', 'mieści się', 2, { budgetRank: 1 }),
      place('Dobromierz', 'NWW', 'mieści się', 3, { budgetRank: 2 }),
      place('Smerzyn', 'Łabiszyn', 'mieści się', 14, { budgetRank: 8 }),
      place('Dąbrowa Wielka', 'NWW', 'mieści się', 4, { budgetRank: 3 }),
      place('Kobylarnia', 'NWW', 'na granicy', 17),
      place('Gorzeń', 'Nakło', 'na granicy', 23),
      place('Strzelce Górne', 'Dobrcz', 'ponad budżet', 51),
    ]
    const summary = summarize(places, ['Strzelce Górne', 'Smerzyn', 'Atlantyda'])

    expect(summary.inBudget.map((p) => p.name)).toEqual(['Dziemionna', 'Dobromierz', 'Dąbrowa Wielka'])
    expect(summary.borderline.map((p) => p.name)).toEqual(['Olimpin', 'Kobylarnia'])
    expect(summary.favourites.map((p) => p.name)).toEqual(['Strzelce Górne', 'Smerzyn'])
  })
})

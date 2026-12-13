import type { BudgetFilter, BudgetStatus, Place } from '../types'

const BUDGET_STATUSES: BudgetStatus[] = ['mieści się', 'na granicy', 'ponad budżet']

/** A number from a CSV field, or null when the field is empty. */
export function toNumber(value: string | undefined): number | null {
  if (value == null || value.trim() === '') {
    return null
  }

  const n = Number(value)

  return Number.isFinite(n) ? n : null
}

function requiredNumber(row: Record<string, string>, column: string): number {
  const n = toNumber(row[column])

  if (n == null) {
    throw new Error(`Brak liczby w kolumnie ${column} (${row.miejscowosc ?? '?'})`)
  }

  return n
}

export function placeKey(gmina: string, name: string): string {
  return `${gmina}|${name}`
}

/** One row of dane/ranking.csv as a typed place. Throws when the file format has changed. */
export function toPlace(row: Record<string, string>): Place {
  const budget = row.budzet as BudgetStatus

  if (!BUDGET_STATUSES.includes(budget)) {
    throw new Error(`Nieznana wartość w kolumnie budzet: "${row.budzet}" (${row.miejscowosc})`)
  }

  return {
    key: placeKey(row.gmina, row.miejscowosc),
    rank: toNumber(row.miejsce_w_rankingu),
    gmina: row.gmina,
    name: row.miejscowosc,
    type: row.typ,
    ranked: row.typ === 'miejscowość',
    addresses: requiredNumber(row, 'adresy'),
    score: requiredNumber(row, 'ocena_laczna'),
    scores: {
      price: requiredNumber(row, 'ocena_cena'),
      noise: requiredNumber(row, 'ocena_halas'),
      water: requiredNumber(row, 'ocena_woda_teren'),
      commute: requiredNumber(row, 'ocena_dojazd'),
      other: requiredNumber(row, 'ocena_inne'),
    },
    surroundings: toNumber(row.atut_otoczenie),
    price: requiredNumber(row, 'cena_zl_m2'),
    priceSource: row.cena_zrodlo,
    budget,
    budgetDiffPct: requiredNumber(row, 'cena_vs_budzet_proc'),
    budgetRank: toNumber(row.miejsce_w_budzecie),
    minToCentre: toNumber(row.min_do_centrum),
    minToAirport: toNumber(row.min_do_lotniska),
    generalPlan: row.plan_ogolny,
    planningNote: row.uwaga_planistyczna,
    notes: row.uwagi,
    lat: requiredNumber(row, 'lat'),
    lon: requiredNumber(row, 'lon'),
  }
}

/** For places (typical price) and offers (asking price) alike. */
export function matchesBudget(item: { budget: BudgetStatus }, filter: BudgetFilter): boolean {
  if (filter === 'fits') {
    return item.budget === 'mieści się'
  }

  if (filter === 'upToBorderline') {
    return item.budget !== 'ponad budżet'
  }

  return true
}

/** Lowercase, without Polish diacritics: "Łabiszyn" and "labiszyn" match. */
export function foldText(text: string): string {
  return text
    .toLocaleLowerCase('pl')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

export interface RankingFilter {
  budget: BudgetFilter
  /** '' = every gmina. */
  gmina: string
  query: string
  /** Also city districts and hamlets, which are outside the ranking. */
  showUnranked: boolean
}

export function filterPlaces(places: Place[], filter: RankingFilter): Place[] {
  const query = foldText(filter.query.trim())

  return places.filter((place) => (filter.showUnranked || place.ranked)
    && matchesBudget(place, filter.budget)
    && (filter.gmina === '' || place.gmina === filter.gmina)
    && (query === '' || foldText(`${place.name} ${place.gmina}`).includes(query)))
}

export type SortKey = 'rank' | 'name' | 'gmina' | 'score' | 'price' | 'minToCentre' | 'minToAirport' | 'noise' | 'water'

function sortValue(place: Place, key: SortKey): number | string | null {
  switch (key) {
    case 'name':
      return place.name
    case 'gmina':
      return place.gmina
    case 'noise':
      return place.scores.noise
    case 'water':
      return place.scores.water
    default:
      return place[key]
  }
}

const collator = new Intl.Collator('pl')

/** A sorted copy. Empty values (places outside the ranking) always go last; ties keep their order. */
export function sortPlaces(places: Place[], key: SortKey, descending: boolean): Place[] {
  return [...places].sort((a, b) => {
    const x = sortValue(a, key)
    const y = sortValue(b, key)

    if (x == null && y == null) {
      return 0
    }

    if (x == null) {
      return 1
    }

    if (y == null) {
      return -1
    }

    const order = typeof x === 'string' || typeof y === 'string'
      ? collator.compare(String(x), String(y))
      : x - y

    return descending ? -order : order
  })
}

/** Gminas of the ranked places, alphabetically. */
export function gminas(places: Place[]): string[] {
  return [...new Set(places.filter((place) => place.ranked).map((place) => place.gmina))].sort(collator.compare)
}

export interface Summary {
  /** Best places that fit the budget. */
  inBudget: Place[]
  /** Best places just over it (cheaper offers do turn up there). */
  borderline: Place[]
  favourites: Place[]
}

export function summarize(places: Place[], favourites: string[]): Summary {
  const ranked = places.filter((place) => place.ranked)
  const byBudgetRank = ranked
    .filter((place) => place.budgetRank != null)
    .sort((a, b) => (a.budgetRank ?? 0) - (b.budgetRank ?? 0))
  const borderline = ranked
    .filter((place) => place.budget === 'na granicy')
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))

  return {
    inBudget: byBudgetRank.slice(0, 3),
    borderline: borderline.slice(0, 2),
    favourites: favourites
      .map((name) => places.find((place) => place.name === name))
      .filter((place): place is Place => place != null),
  }
}

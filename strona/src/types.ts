import type { FeatureCollection } from 'geojson'

/** How a place's typical price compares with the budget (column `budzet` in ranking.csv). */
export type BudgetStatus = 'mieści się' | 'na granicy' | 'ponad budżet'

/** Which places the map and the ranking show. */
export type BudgetFilter = 'all' | 'fits' | 'upToBorderline'

/** One row of dane/ranking.csv. */
export interface Place {
  /** `gmina|name`: village names repeat between gminas. */
  key: string
  /** Place in the overall ranking; null for city districts and hamlets outside it. */
  rank: number | null
  gmina: string
  name: string
  type: string
  /** In the ranking (a village or town with enough addresses). */
  ranked: boolean
  addresses: number
  score: number
  scores: {
    price: number
    noise: number
    water: number
    commute: number
    other: number
  }
  /** Forest and lakes nearby, 0–100 (not part of the score). */
  surroundings: number | null
  /** Typical price, zł/m². */
  price: number
  /** `miejscowość` (prices for the place itself) or `średnia gminy`. */
  priceSource: string
  budget: BudgetStatus
  /** Typical price against the budget, in per cent. */
  budgetDiffPct: number
  /** Place among the ranked places that fit the budget. */
  budgetRank: number | null
  minToCentre: number | null
  minToAirport: number | null
  generalPlan: string
  planningNote: string
  notes: string
  lat: number
  lon: number
}

/** dane/parametry.json, written by skrypty/03_ocena.py. */
export interface Params {
  stan_na: string
  budzet_zl_m2: number
  miesci_sie_do_zl_m2: number
  na_granicy_do_zl_m2: number
  wagi: Record<string, number>
  ulubione: string[]
  min_adresow: number
}

/** One entry of dane/pliki.json, written by scripts/kopiuj-dane.mjs. */
export interface DataFile {
  name: string
  bytes: number
}

export interface SiteData {
  places: Place[]
  params: Params
  layers: FeatureCollection
  report: string
  files: DataFile[]
  offers: Offer[]
}

/** One row of dane/oferty.csv: a listing picked by hand, priced against the budget. */
export interface Offer {
  /** When the listing was checked (YYYY-MM-DD). */
  checked: string
  gmina: string
  village: string
  /** m² */
  area: number
  /** zł */
  price: number
  /** zł/m², rounded: the budget label follows the shown number. */
  pricePerM2: number
  budget: BudgetStatus
  budgetDiffPct: number
  /** `MPZP`, `WZ`, `pozwolenie na budowę`, `brak` (the listing says there is neither plan nor WZ) or `brak informacji`. */
  planning: string
  utilities: string
  /** `biuro`, `właściciel` or `nie ustalono`. */
  seller: string
  agency: string
  /** The agency's profile page, if known. */
  agencyUrl: string
  portal: string
  url: string
  notes: string
  /** `portal`: checked on the listing page (a portal or the agency's own site); `wyszukiwarka`: known only from search results. */
  source: string
  /** The village in the ranking (null if the names don't match). */
  place: Place | null
}

/** A heading of the report, for its table of contents. */
export interface TocEntry {
  id: string
  text: string
  level: number
}

/** The place picked on the map or in the ranking; `from` decides whether the map moves. */
export interface Selection {
  key: string
  from: 'map' | 'list'
}

import { parseCsvRecords } from './csv'
import { placeKey, toNumber } from './places'
import type { BudgetStatus, Offer, Params, Place } from '../types'

/** The thresholds skrypty/03_ocena.py uses for villages' typical prices, applied to an asking price. */
export function budgetStatus(pricePerM2: number, params: Params): BudgetStatus {
  if (pricePerM2 <= params.miesci_sie_do_zl_m2) {
    return 'mieści się'
  }

  if (pricePerM2 <= params.na_granicy_do_zl_m2) {
    return 'na granicy'
  }

  return 'ponad budżet'
}

/** One row of dane/oferty.csv. Throws on a missing or non-positive area or price. */
export function toOffer(row: Record<string, string>, params: Params, places: Map<string, Place>): Offer {
  const area = toNumber(row.powierzchnia_m2)
  const price = toNumber(row.cena_zl)

  if (area == null || area <= 0 || price == null || price <= 0) {
    throw new Error(`Zła powierzchnia albo cena w dane/oferty.csv: ${row.url ?? row.miejscowosc}`)
  }

  const pricePerM2 = Math.round(price / area)

  return {
    checked: row.sprawdzono,
    gmina: row.gmina,
    village: row.miejscowosc,
    area,
    price,
    pricePerM2,
    budget: budgetStatus(pricePerM2, params),
    budgetDiffPct: Math.round(100 * (pricePerM2 / params.budzet_zl_m2 - 1)),
    planning: row.podstawa_zabudowy,
    utilities: row.media,
    seller: row.sprzedajacy,
    agency: row.biuro,
    agencyUrl: row.biuro_profil,
    portal: row.portal,
    url: row.url,
    notes: row.uwagi,
    source: row.zrodlo ?? '',
    place: places.get(placeKey(row.gmina, row.miejscowosc)) ?? null,
  }
}

export function parseOffers(csv: string, params: Params, places: Place[]): Offer[] {
  const byKey = new Map(places.map((place) => [place.key, place]))

  return parseCsvRecords(csv).map((row) => toOffer(row, params, byKey))
}

const BUDGET_ORDER: Record<BudgetStatus, number> = { 'mieści się': 0, 'na granicy': 1, 'ponad budżet': 2 }

/** In budget first, then by the village's overall rank, then the cheapest per m². */
export function sortOffers(offers: Offer[]): Offer[] {
  return [...offers].sort((a, b) => BUDGET_ORDER[a.budget] - BUDGET_ORDER[b.budget]
    || (a.place?.rank ?? Number.MAX_SAFE_INTEGER) - (b.place?.rank ?? Number.MAX_SAFE_INTEGER)
    || a.pricePerM2 - b.pricePerM2)
}

/** The newest check date, for "stan na". */
export function latestCheck(offers: Offer[]): string | null {
  return offers.map((offer) => offer.checked).sort().at(-1) ?? null
}

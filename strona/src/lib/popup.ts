import { budgetText, formatMinutes, formatPrice } from './format'
import { escapeHtml } from './report'
import type { Place } from '../types'

/** The HTML of a place's map popup. */
export function popupHtml(place: Place, favourite: boolean, rankedTotal: number): string {
  const rank = place.rank == null
    ? escapeHtml(place.type)
    : `Miejsce w rankingu: <b>${place.rank}</b> z ${rankedTotal}${place.budgetRank == null ? '' : ` (${place.budgetRank}. w budżecie)`}`
  const lines = [
    `<div class="popup-title">${escapeHtml(place.name)}${favourite ? ' <span title="Twój faworyt">★</span>' : ''}</div>`,
    `<div class="popup-muted">gmina ${escapeHtml(place.gmina)}</div>`,
    `<div>${rank}</div>`,
    `<div>Ocena łączna: <b>${place.score}</b>/100</div>`,
    `<div>Cena: ok. ${formatPrice(place.price)}, ${budgetText(place)}</div>`,
    `<div>Dojazd: ${formatMinutes(place.minToCentre)} do centrum, ${formatMinutes(place.minToAirport)} na lotnisko</div>`,
    `<div>Plan ogólny gminy: ${escapeHtml(place.generalPlan)}</div>`,
  ]

  if (place.notes) {
    lines.push(`<div class="popup-note">${escapeHtml(place.notes)}</div>`)
  }

  return lines.join('')
}

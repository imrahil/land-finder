import type { Place } from '../types'

const NBSP = '\u00a0'
const numberFormat = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

export function formatNumber(n: number): string {
  return numberFormat.format(n)
}

export function formatPrice(n: number): string {
  return `${formatNumber(n)}${NBSP}zł/m²`
}

/** "+75 %", "−5 %", "±0 %". */
export function formatPct(n: number): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '±'

  return `${sign}${formatNumber(Math.abs(n))}${NBSP}%`
}

export function formatMinutes(n: number | null): string {
  return n == null ? '–' : `${formatNumber(n)}${NBSP}min`
}

/** "75 000 zł" */
export function formatZloty(n: number): string {
  return `${formatNumber(n)}${NBSP}zł`
}

/** "2026-12-13" -> "13 grudnia 2026" (midday, so no time zone moves the day). */
export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatBytes(n: number): string {
  if (n < 1024) {
    return `${n}${NBSP}B`
  }

  if (n < 1024 * 1024) {
    return `${formatNumber(Math.round(n / 102.4) / 10)}${NBSP}KB`
  }

  return `${formatNumber(Math.round(n / (1024 * 102.4)) / 10)}${NBSP}MB`
}

/** "mieści się w budżecie (+5 %)", "na granicy budżetu (+30 %)", "ponad budżet (+75 %)". */
export function budgetText(place: Place): string {
  const pct = formatPct(place.budgetDiffPct)

  switch (place.budget) {
    case 'mieści się':
      return `mieści się w budżecie (${pct})`
    case 'na granicy':
      return `na granicy budżetu (${pct})`
    default:
      return `ponad budżet (${pct})`
  }
}

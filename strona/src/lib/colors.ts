import type { BudgetStatus } from '../types'

/** Score colours: the same thresholds as the GitHub map made by skrypty/03_ocena.py. */
export function scoreColor(score: number): string {
  if (score >= 82) {
    return '#1a9850'
  }

  if (score >= 78) {
    return '#91cf60'
  }

  if (score >= 74) {
    return '#fee08b'
  }

  if (score >= 70) {
    return '#fc8d59'
  }

  return '#d73027'
}

/** Readable text on a score colour: white on the dark green and red ends of the scale. */
export function scoreTextColor(score: number): string {
  return score >= 82 || score < 70 ? '#ffffff' : '#1f2937'
}

/** City districts and hamlets, which are outside the ranking. */
export const UNRANKED_COLOR = '#9ca3af'

export const SCORE_LEGEND = [
  { color: '#1a9850', label: '82 i więcej' },
  { color: '#91cf60', label: '78–81' },
  { color: '#fee08b', label: '74–77' },
  { color: '#fc8d59', label: '70–73' },
  { color: '#d73027', label: 'poniżej 70' },
  { color: UNRANKED_COLOR, label: 'poza rankingiem' },
]

interface BudgetStyle {
  /** Tailwind classes of the badge. */
  badge: string
  /** Map marker outline. */
  stroke: string
  weight: number
  dash?: string
}

export const BUDGET_STYLES: Record<BudgetStatus, BudgetStyle> = {
  'mieści się': { badge: 'bg-emerald-100 text-emerald-800 ring-emerald-600/30', stroke: '#064e3b', weight: 3 },
  'na granicy': { badge: 'bg-amber-100 text-amber-900 ring-amber-600/30', stroke: '#92400e', weight: 2.5, dash: '4 3' },
  'ponad budżet': { badge: 'bg-rose-100 text-rose-800 ring-rose-600/30', stroke: '#ffffff', weight: 1 },
}

/** Badge classes for an offer's planning basis: a building permit or a local plan is the safest, no basis at all the riskiest. */
export function planningBadge(planning: string): string {
  if (planning === 'pozwolenie na budowę') {
    return 'bg-emerald-200 text-emerald-900 ring-emerald-700/40'
  }

  if (planning === 'MPZP') {
    return 'bg-emerald-100 text-emerald-800 ring-emerald-600/30'
  }

  if (planning === 'WZ') {
    return 'bg-sky-100 text-sky-800 ring-sky-600/30'
  }

  if (planning === 'brak') {
    return 'bg-rose-100 text-rose-800 ring-rose-600/30'
  }

  return 'bg-slate-100 text-slate-600 ring-slate-400/30'
}

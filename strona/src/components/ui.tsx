import type { ReactNode } from 'react'
import { BUDGET_STYLES, scoreColor, scoreTextColor, UNRANKED_COLOR } from '../lib/colors'
import { formatPct } from '../lib/format'
import type { BudgetFilter, BudgetStatus, Place } from '../types'

interface SectionProps {
  id: string
  title: string
  description?: ReactNode
  children: ReactNode
}

/** A subpage: its title on the green band, the content below. */
export function Section({ id, title, description, children }: SectionProps) {
  return (
    <section id={id}>
      <div className="fields bg-pine-900 text-white">
        <div className="mx-auto max-w-7xl px-4 pt-4 pb-6 sm:px-6 sm:pt-8 sm:pb-10">
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight font-stretch-expanded sm:text-5xl">{title}</h2>
          {description && <div className="mt-2 max-w-2xl text-[15px] text-pine-100 sm:mt-3 sm:text-base">{description}</div>}
        </div>
      </div>
      <div className="enter mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">{children}</div>
    </section>
  )
}

export function BudgetBadge({ status, pct }: { status: BudgetStatus, pct?: number }) {
  return (
    <span
      data-testid="budget-badge"
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold ring-1 ring-inset ${BUDGET_STYLES[status].badge}`}
    >
      {status}
      {pct != null && ` (${formatPct(pct)})`}
    </span>
  )
}

/** The overall score inside a ring filled to that score, in the colour of the map scale. */
export function ScoreRing({ score }: { score: number }) {
  return (
    <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white text-pine-950">
      <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" className="stroke-moss-200" />
        <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" pathLength="100" strokeDasharray={`${score} 100`} stroke={scoreColor(score)} />
      </svg>
      <span className="sr-only">ocena</span>
      <span className="text-lg font-extrabold">{score}</span>
    </span>
  )
}

/** The overall score on its colour; grey outside the ranking. */
export function ScoreChip({ place }: { place: Place }) {
  return (
    <span
      className="inline-block min-w-10 shrink-0 rounded-lg px-2 py-1 text-center text-base leading-tight font-bold"
      style={{
        background: place.ranked ? scoreColor(place.score) : UNRANKED_COLOR,
        color: place.ranked ? scoreTextColor(place.score) : '#ffffff',
      }}
    >
      {place.score}
    </span>
  )
}

const FILTER_OPTIONS: { value: BudgetFilter, label: string }[] = [
  { value: 'all', label: 'Wszystkie' },
  { value: 'fits', label: 'W budżecie' },
  { value: 'upToBorderline', label: 'W budżecie i na granicy' },
]

interface BudgetFilterControlProps {
  value: BudgetFilter
  onChange: (value: BudgetFilter) => void
  counts: Record<BudgetFilter, number>
}

/** Shared by the map and the ranking, so both always show the same places. */
export function BudgetFilterControl({ value, onChange, counts }: BudgetFilterControlProps) {
  return (
    <div role="radiogroup" aria-label="Pokaż miejscowości" className="col-span-2 grid w-full grid-cols-3 gap-1 rounded-2xl bg-moss-100 p-1 sm:rounded-full sm:inline-flex sm:w-auto">
      {FILTER_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 cursor-pointer rounded-xl px-2 py-2 text-[13px] leading-tight font-semibold transition-colors sm:min-h-10 sm:rounded-full sm:px-4 sm:py-1.5 sm:text-sm ${value === option.value
            ? 'bg-pine-900 text-white'
            : 'text-moss-600 hover:text-pine-950'}`}
        >
          {option.label}
          <span className="ml-1.5 text-[13px] opacity-75">{counts[option.value]}</span>
        </button>
      ))}
    </div>
  )
}

import type { ReactNode } from 'react'
import { BUDGET_STYLES } from '../lib/colors'
import { formatPct } from '../lib/format'
import type { BudgetFilter, BudgetStatus } from '../types'

interface SectionProps {
  id: string
  title: string
  description?: ReactNode
  children: ReactNode
}

export function Section({ id, title, description, children }: SectionProps) {
  return (
    <section id={id} className="py-6 first:pt-6 sm:py-10 sm:first:pt-8">
      <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h2>
      {description && <div className="mt-1 max-w-3xl text-[15px] text-slate-600 sm:text-base">{description}</div>}
      <div className="mt-4 sm:mt-5">{children}</div>
    </section>
  )
}

export function BudgetBadge({ status, pct }: { status: BudgetStatus, pct?: number }) {
  return (
    <span
      data-testid="budget-badge"
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${BUDGET_STYLES[status].badge}`}
    >
      {status}
      {pct != null && ` (${formatPct(pct)})`}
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
    <div role="radiogroup" aria-label="Pokaż miejscowości" className="col-span-2 grid w-full grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 sm:inline-flex sm:w-auto">
      {FILTER_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-md px-2 py-2 text-[13px] leading-tight font-medium transition sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-sm ${value === option.value
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-slate-600 hover:text-slate-900'}`}
        >
          {option.label}
          <span className="ml-1.5 text-xs text-slate-500">{counts[option.value]}</span>
        </button>
      ))}
    </div>
  )
}

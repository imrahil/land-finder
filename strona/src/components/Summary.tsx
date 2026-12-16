import { useMemo } from 'react'
import { formatMinutes, formatPrice } from '../lib/format'
import { summarize } from '../lib/places'
import { extractSection, renderMarkdown } from '../lib/report'
import type { Params, Place } from '../types'
import { BudgetBadge } from './ui'

interface SummaryProps {
  places: Place[]
  params: Params
  report: string
  onSelect: (key: string) => void
}

export function Summary({ places, params, report, onSelect }: SummaryProps) {
  const summary = useMemo(() => summarize(places, params.ulubione), [places, params])
  const rankedTotal = useMemo(() => places.filter((place) => place.ranked).length, [places])
  const keyPoints = useMemo(() => renderMarkdown(extractSection(report, 'W skrócie'), []).html, [report])

  return (
    <div className="space-y-4 sm:space-y-8">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          title="Najlepsze w budżecie"
          hint={`typowa cena do ${params.miesci_sie_do_zl_m2} zł/m²`}
          testId="summary-in-budget"
          places={summary.inBudget}
          rankedTotal={rankedTotal}
          onSelect={onSelect}
        />
        <Card
          title="Na granicy budżetu"
          hint={`typowo do ${params.na_granicy_do_zl_m2} zł/m², tańsze oferty się zdarzają`}
          testId="summary-borderline"
          places={summary.borderline}
          rankedTotal={rankedTotal}
          onSelect={onSelect}
        />
        <Card
          title="Twoi faworyci"
          hint="porównaj z najlepszymi w budżecie"
          testId="summary-favourites"
          places={summary.favourites}
          rankedTotal={rankedTotal}
          onSelect={onSelect}
        />
      </div>
      {keyPoints && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-slate-900">W skrócie</h3>
          <div className="prose prose-sm prose-slate mt-3 max-w-none break-words sm:prose-base prose-a:text-emerald-700" dangerouslySetInnerHTML={{ __html: keyPoints }} />
        </div>
      )}
    </div>
  )
}

interface CardProps {
  title: string
  hint: string
  testId: string
  places: Place[]
  rankedTotal: number
  onSelect: (key: string) => void
}

function Card({ title, hint, testId, places, rankedTotal, onSelect }: CardProps) {
  return (
    <div data-testid={testId} className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="px-2 text-base font-semibold text-slate-900">{title}</h3>
      <p className="px-2 text-sm text-slate-500">{hint}</p>
      <ul className="mt-2 divide-y divide-slate-100">
        {places.map((place) => (
          <li key={place.key}>
            <button
              type="button"
              onClick={() => onSelect(place.key)}
              className="min-h-11 w-full rounded-lg p-2 text-left hover:bg-slate-50 active:bg-emerald-50"
              title="Pokaż na mapie"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-slate-900">{place.name}</span>
                <span className="text-sm whitespace-nowrap text-slate-500">ocena {place.score}</span>
              </div>
              <div className="text-sm text-slate-500">
                gmina {place.gmina}
                {place.rank != null && ` · ${place.rank}. z ${rankedTotal}`}
                {place.budgetRank != null && ` (${place.budgetRank}. w budżecie)`}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-medium text-slate-800">{formatPrice(place.price)}</span>
                <BudgetBadge status={place.budget} pct={place.budgetDiffPct} />
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {formatMinutes(place.minToCentre)} do centrum · {formatMinutes(place.minToAirport)} na lotnisko
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

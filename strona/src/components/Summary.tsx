import { useMemo } from 'react'
import { formatMinutes, formatPrice } from '../lib/format'
import { summarize } from '../lib/places'
import { extractSection, renderMarkdown } from '../lib/report'
import type { Params, Place } from '../types'
import { BudgetBadge, ScoreRing } from './ui'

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
    <div className="space-y-4 sm:space-y-6">
      <Panel
        title="Najlepsze w budżecie"
        hint={`typowa cena do ${params.miesci_sie_do_zl_m2} zł/m²`}
        testId="summary-in-budget"
        className="bg-canola-400 text-pine-950"
        columns="md:grid-cols-3"
        places={summary.inBudget}
        rankedTotal={rankedTotal}
        onSelect={onSelect}
      />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Panel
          title="Twoi faworyci"
          hint="porównaj z najlepszymi w budżecie"
          testId="summary-favourites"
          className="bg-pine-900 text-white"
          columns="sm:grid-cols-2"
          places={summary.favourites}
          rankedTotal={rankedTotal}
          onSelect={onSelect}
        />
        <Panel
          title="Na granicy budżetu"
          hint={`typowo do ${params.na_granicy_do_zl_m2} zł/m², tańsze oferty się zdarzają`}
          testId="summary-borderline"
          className="bg-moss-100 text-pine-950"
          columns="sm:grid-cols-2"
          places={summary.borderline}
          rankedTotal={rankedTotal}
          onSelect={onSelect}
        />
      </div>
      {keyPoints && (
        <div className="grid gap-x-10 gap-y-3 py-6 sm:py-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <h3 className="self-start text-2xl font-extrabold tracking-tight text-pine-900 font-stretch-expanded sm:text-3xl lg:sticky lg:top-24">W skrócie</h3>
          <div className="prose prose-sm max-w-none break-words sm:prose-base" dangerouslySetInnerHTML={{ __html: keyPoints }} />
        </div>
      )}
    </div>
  )
}

interface PanelProps {
  title: string
  hint: string
  testId: string
  /** Ground and text colour; the score bars inside follow the text colour. */
  className: string
  columns: string
  places: Place[]
  rankedTotal: number
  onSelect: (key: string) => void
}

function Panel({ title, hint, testId, className, columns, places, rankedTotal, onSelect }: PanelProps) {
  return (
    <div data-testid={testId} className={`rounded-3xl p-2 sm:p-4 ${className}`}>
      <div className="px-3 pt-3 sm:px-4">
        <h3 className="text-xl font-extrabold tracking-tight font-stretch-expanded sm:text-2xl">{title}</h3>
        <p className="mt-0.5 text-sm opacity-80">{hint}</p>
      </div>
      <ul className={`mt-2 grid ${columns}`}>
        {places.map((place) => (
          <li key={place.key} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(place.key)}
              className="flex h-full w-full cursor-pointer flex-col rounded-2xl p-3 text-left transition-colors hover:bg-white/20 active:bg-white/30 sm:p-4"
              title="Pokaż na mapie"
            >
              <span className="flex w-full items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-xl leading-tight font-bold">{place.name}</span>
                  <span className="mt-1 block text-sm opacity-80">
                    gmina {place.gmina}
                    {place.rank != null && (
                      <span className="block">
                        {place.rank}. z {rankedTotal}
                        {place.budgetRank != null && ` (${place.budgetRank}. w budżecie)`}
                      </span>
                    )}
                  </span>
                </span>
                <ScoreRing score={place.score} />
              </span>
              <span className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-lg font-bold whitespace-nowrap">{formatPrice(place.price)}</span>
                <BudgetBadge status={place.budget} pct={place.budgetDiffPct} />
              </span>
              <span className="mt-1 mb-4 block text-sm">
                {formatMinutes(place.minToCentre)} do centrum · {formatMinutes(place.minToAirport)} na lotnisko
              </span>
              <ScoreBars scores={place.scores} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const CRITERIA: { key: keyof Place['scores'], label: string }[] = [
  { key: 'price', label: 'cena' },
  { key: 'noise', label: 'hałas' },
  { key: 'commute', label: 'dojazd' },
  { key: 'water', label: 'woda' },
  { key: 'other', label: 'inne' },
]

/** The five partial scores (0–100, more is better), so places can be compared at a glance. */
function ScoreBars({ scores }: { scores: Place['scores'] }) {
  return (
    <span className="mt-auto grid w-full max-w-sm grid-cols-5 gap-1.5 text-center text-[13px]">
      {CRITERIA.map(({ key, label }) => (
        <span key={key} className="min-w-0">
          <span className="block font-semibold">{scores[key]}</span>
          <span className="relative my-1 block h-10 overflow-hidden rounded-md bg-current/15">
            <span className="absolute inset-x-0 bottom-0 bg-current" style={{ height: `${scores[key]}%` }} />
          </span>
          {label}
        </span>
      ))}
    </span>
  )
}

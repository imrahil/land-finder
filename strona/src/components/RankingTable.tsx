import { useMemo, useState, type KeyboardEvent } from 'react'
import { scoreColor, scoreTextColor, UNRANKED_COLOR } from '../lib/colors'
import { formatMinutes, formatPrice } from '../lib/format'
import { filterPlaces, gminas, sortPlaces, type SortKey } from '../lib/places'
import type { BudgetFilter, Place } from '../types'
import { BudgetBadge, BudgetFilterControl } from './ui'

interface Column {
  key: SortKey | null
  label: string
  title?: string
  numeric?: boolean
  className?: string
}

const COLUMNS: Column[] = [
  { key: 'rank', label: '#', title: 'Miejsce w rankingu ogólnym', numeric: true },
  { key: 'name', label: 'Miejscowość' },
  { key: 'gmina', label: 'Gmina', className: 'hidden md:table-cell' },
  { key: 'score', label: 'Ocena', title: 'Ocena łączna 0–100', numeric: true },
  { key: 'price', label: 'Cena', title: 'Typowa cena działki budowlanej', numeric: true },
  { key: null, label: 'Budżet' },
  { key: 'minToCentre', label: 'Centrum', title: 'Dojazd do Starego Rynku poza szczytem', numeric: true, className: 'hidden sm:table-cell' },
  { key: 'minToAirport', label: 'Lotnisko', title: 'Dojazd na lotnisko BZG poza szczytem', numeric: true, className: 'hidden sm:table-cell' },
  { key: 'noise', label: 'Hałas', title: 'Ocena hałasu 0–100 (więcej = ciszej)', numeric: true, className: 'hidden lg:table-cell' },
  { key: 'water', label: 'Woda', title: 'Ocena wody i terenu 0–100 (więcej = bezpieczniej)', numeric: true, className: 'hidden lg:table-cell' },
  { key: null, label: 'Plan ogólny', className: 'hidden xl:table-cell' },
]

/** Higher is better for scores, so they sort from the top first. */
const DESCENDING_FIRST: SortKey[] = ['score', 'noise', 'water']

interface RankingTableProps {
  places: Place[]
  favourites: string[]
  budgetFilter: BudgetFilter
  onBudgetFilterChange: (value: BudgetFilter) => void
  counts: Record<BudgetFilter, number>
  selectedKey: string | null
  onSelect: (key: string) => void
}

export function RankingTable({ places, favourites, budgetFilter, onBudgetFilterChange, counts, selectedKey, onSelect }: RankingTableProps) {
  const [gmina, setGmina] = useState('')
  const [query, setQuery] = useState('')
  const [showUnranked, setShowUnranked] = useState(false)
  const [sort, setSort] = useState<{ key: SortKey, descending: boolean }>({ key: 'rank', descending: false })
  const gminaOptions = useMemo(() => gminas(places), [places])
  const rows = useMemo(
    () => sortPlaces(filterPlaces(places, { budget: budgetFilter, gmina, query, showUnranked }), sort.key, sort.descending),
    [places, budgetFilter, gmina, query, showUnranked, sort],
  )

  function sortBy(key: SortKey) {
    setSort((current) => (current.key === key
      ? { key, descending: !current.descending }
      : { key, descending: DESCENDING_FIRST.includes(key) }))
  }

  function onRowKey(event: KeyboardEvent, key: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(key)
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end sm:gap-x-4">
        <BudgetFilterControl value={budgetFilter} onChange={onBudgetFilterChange} counts={counts} />
        <label className="text-sm text-slate-600">
          Gmina
          <select
            value={gmina}
            onChange={(event) => setGmina(event.target.value)}
            className="mt-1 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-base text-slate-900 sm:min-h-0 sm:w-auto sm:py-1.5 sm:text-sm"
          >
            <option value="">wszystkie</option>
            {gminaOptions.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-600">
          Szukaj
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="np. Smerzyn"
            className="mt-1 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-base text-slate-900 sm:min-h-0 sm:w-44 sm:py-1.5 sm:text-sm"
          />
        </label>
        <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm text-slate-600 sm:min-h-0 sm:pb-2">
          <input type="checkbox" className="h-5 w-5 shrink-0" checked={showUnranked} onChange={(event) => setShowUnranked(event.target.checked)} />
          także dzielnice miasta i przysiółki
        </label>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p data-testid="ranking-count" className="text-sm text-slate-500">
          Pokazano: {rows.length}.<span className="hidden md:inline"> Kliknij wiersz, żeby zobaczyć miejscowość na mapie.</span>
        </p>
        <label className="text-sm text-slate-600 md:hidden">
          Sortuj
          <select
            value={sort.key}
            onChange={(event) => setSort({ key: event.target.value as SortKey, descending: DESCENDING_FIRST.includes(event.target.value as SortKey) })}
            className="mt-1 block min-h-11 rounded-md border border-slate-300 bg-white px-2 py-2 text-base text-slate-900"
          >
            <option value="rank">miejsce w rankingu</option>
            <option value="score">ocena</option>
            <option value="price">cena</option>
            <option value="name">nazwa</option>
            <option value="minToCentre">dojazd do centrum</option>
            <option value="minToAirport">dojazd na lotnisko</option>
            <option value="noise">hałas (ciszej wyżej)</option>
            <option value="water">woda i teren</option>
          </select>
        </label>
      </div>
      <ul className="mt-2 space-y-2 md:hidden">
        {rows.map((place) => {
          const favourite = favourites.includes(place.name)

          return (
            <li key={place.key}>
              <button
                type="button"
                data-testid="ranking-card"
                onClick={() => onSelect(place.key)}
                className={`w-full rounded-xl border bg-white p-3 text-left active:bg-emerald-50 ${
                  place.key === selectedKey ? 'border-emerald-500' : 'border-slate-200'
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="font-semibold text-slate-900">
                      {favourite && <span title="Twój faworyt" className="mr-1 text-amber-500">★</span>}
                      {place.rank != null && <span className="mr-1 text-slate-500">{place.rank}.</span>}
                      {place.name}
                    </span>
                    <span className="block text-xs text-slate-500">gmina {place.gmina}</span>
                  </span>
                  <span
                    className="inline-block min-w-9 shrink-0 rounded-md px-1.5 py-1 text-center font-semibold tabular-nums"
                    style={{
                      background: place.ranked ? scoreColor(place.score) : UNRANKED_COLOR,
                      color: place.ranked ? scoreTextColor(place.score) : '#ffffff',
                    }}
                  >
                    {place.score}
                  </span>
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="font-medium whitespace-nowrap text-slate-800">{formatPrice(place.price)}</span>
                  <span data-testid="ranking-card-budget">
                    <BudgetBadge status={place.budget} />
                  </span>
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {formatMinutes(place.minToCentre)} do centrum · {formatMinutes(place.minToAirport)} na lotnisko
                  {' · '}hałas {place.scores.noise} · woda {place.scores.water}
                </span>
                {place.notes && <span className="mt-1 line-clamp-2 block text-xs text-slate-500">{place.notes}</span>}
              </button>
            </li>
          )
        })}
        {rows.length === 0 && (
          <li className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
            Żadna miejscowość nie pasuje do filtrów.
          </li>
        )}
      </ul>
      <div className="mt-2 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
        <table data-testid="ranking-table" className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              {COLUMNS.map((column) => {
                const active = column.key != null && column.key === sort.key

                return (
                  <th
                    key={column.label}
                    scope="col"
                    title={column.title}
                    aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}
                    className={`px-3 py-2 font-semibold ${column.numeric ? 'text-right' : ''} ${column.className ?? ''}`}
                  >
                    {column.key == null
                      ? column.label
                      : (
                        <button type="button" onClick={() => sortBy(column.key as SortKey)} className="uppercase hover:text-slate-900">
                          {column.label}
                          {active && (sort.descending ? ' ↓' : ' ↑')}
                        </button>
                      )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((place) => {
              const favourite = favourites.includes(place.name)

              return (
                <tr
                  key={place.key}
                  data-testid="ranking-row"
                  data-name={place.name}
                  tabIndex={0}
                  onClick={() => onSelect(place.key)}
                  onKeyDown={(event) => onRowKey(event, place.key)}
                  className={`cursor-pointer align-top hover:bg-slate-50 focus:bg-slate-50 focus:outline-none ${place.key === selectedKey ? 'bg-emerald-50' : ''}`}
                >
                  <td className="px-3 py-2 text-right text-slate-500 tabular-nums">{place.rank ?? '–'}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">
                      {favourite && <span title="Twój faworyt" className="mr-1 text-amber-500">★</span>}
                      {place.name}
                    </div>
                    <div className="text-xs text-slate-500 md:hidden">{place.gmina}</div>
                    {place.notes && (
                      <div className="mt-0.5 line-clamp-2 max-w-md text-xs text-slate-500" title={place.notes}>{place.notes}</div>
                    )}
                  </td>
                  <td className="hidden px-3 py-2 md:table-cell">{place.gmina}</td>
                  <td className="px-3 py-2 text-right">
                    <span
                      className="inline-block min-w-8 rounded-md px-1.5 py-0.5 text-center font-semibold tabular-nums"
                      style={{
                        background: place.ranked ? scoreColor(place.score) : UNRANKED_COLOR,
                        color: place.ranked ? scoreTextColor(place.score) : '#ffffff',
                      }}
                    >
                      {place.score}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">{formatPrice(place.price)}</td>
                  <td data-testid="budget-cell" className="px-3 py-2">
                    <BudgetBadge status={place.budget} />
                  </td>
                  <td className="hidden px-3 py-2 text-right whitespace-nowrap tabular-nums sm:table-cell">{formatMinutes(place.minToCentre)}</td>
                  <td className="hidden px-3 py-2 text-right whitespace-nowrap tabular-nums sm:table-cell">{formatMinutes(place.minToAirport)}</td>
                  <td className="hidden px-3 py-2 text-right tabular-nums lg:table-cell">{place.scores.noise}</td>
                  <td className="hidden px-3 py-2 text-right tabular-nums lg:table-cell">{place.scores.water}</td>
                  <td className="hidden px-3 py-2 text-slate-600 xl:table-cell">{place.generalPlan}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-slate-500">Żadna miejscowość nie pasuje do filtrów.</p>}
      </div>
    </div>
  )
}

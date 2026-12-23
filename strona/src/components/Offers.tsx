import { useMemo } from 'react'
import { planningBadge } from '../lib/colors'
import { formatDate, formatNumber, formatPrice, formatZloty } from '../lib/format'
import { latestCheck, sortOffers } from '../lib/offers'
import { matchesBudget } from '../lib/places'
import type { BudgetFilter, Offer } from '../types'
import { BudgetBadge, BudgetFilterControl } from './ui'

interface OffersProps {
  offers: Offer[]
  favourites: string[]
  budgetFilter: BudgetFilter
  onBudgetFilterChange: (value: BudgetFilter) => void
  onSelectPlace: (key: string) => void
}

/** Hand-picked listings (dane/oferty.csv), priced against the budget, with the village's rank. */
export function Offers({ offers, favourites, budgetFilter, onBudgetFilterChange, onSelectPlace }: OffersProps) {
  const sorted = useMemo(() => sortOffers(offers), [offers])
  const rows = useMemo(() => sorted.filter((offer) => matchesBudget(offer, budgetFilter)), [sorted, budgetFilter])
  const counts = useMemo(() => ({
    all: offers.length,
    fits: offers.filter((offer) => matchesBudget(offer, 'fits')).length,
    upToBorderline: offers.filter((offer) => matchesBudget(offer, 'upToBorderline')).length,
  }), [offers])
  const checked = latestCheck(offers)

  if (offers.length === 0) {
    return <p className="text-moss-500">Brak wybranych ogłoszeń (dane/oferty.csv).</p>
  }

  return (
    <div>
      <BudgetFilterControl value={budgetFilter} onChange={onBudgetFilterChange} counts={counts} />
      <p className="mt-3 max-w-4xl text-sm text-moss-500">
        Stan na {checked ? formatDate(checked) : '–'}. Każde ogłoszenie sprawdziłem na stronie ogłoszenia (Adresowo,
        Domiporta, strony biur). Otodom blokuje automatyczne sprawdzanie, więc jego ogłoszenia dopisuję tylko wtedy,
        gdy znajdę je też na innym portalu albo na stronie biura. Przed kontaktem otwórz ogłoszenie. „Podstawa
        zabudowy” to MPZP, decyzja WZ, pozwolenie na budowę albo „brak” (ani planu, ani WZ) według ogłoszenia,
        do potwierdzenia w gminie.
      </p>
      <ul className="mt-3 space-y-2 md:hidden">
        {rows.map((offer) => (
          <li key={offer.url} data-testid="offer-card" className="rounded-2xl border border-moss-200 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                disabled={!offer.place}
                onClick={() => offer.place && onSelectPlace(offer.place.key)}
                className="min-h-11 min-w-0 text-left disabled:no-underline"
                title="Pokaż miejscowość na mapie"
              >
                <span className="font-semibold text-pine-950">
                  {favourites.includes(offer.village) && <span title="Twój faworyt" className="mr-1 text-poppy-600">★</span>}
                  {offer.village}
                </span>
                <span className="block text-[13px] text-moss-500">
                  gmina {offer.gmina}
                  {offer.place?.rank != null && ` · ${offer.place.rank}. w rankingu`}
                </span>
              </button>
              <span className="shrink-0 text-right">
                <span className="block font-semibold whitespace-nowrap text-pine-950">{formatZloty(offer.price)}</span>
                <span className="block text-xs whitespace-nowrap text-moss-500">
                  {formatNumber(offer.area)} m² · {formatPrice(offer.pricePerM2)}
                </span>
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span data-testid="offer-card-budget">
                <BudgetBadge status={offer.budget} />
              </span>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ring-1 ring-inset ${planningBadge(offer.planning)}`}>
                {offer.planning}
              </span>
            </div>
            {offer.utilities !== 'brak informacji' && <p className="mt-1.5 text-[13px] text-moss-500">{offer.utilities}</p>}
            {offer.notes && <p className="mt-1.5 text-[13px] text-moss-500">{offer.notes}</p>}
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-moss-100 pt-2">
              <span className="min-w-0 truncate text-[13px] text-moss-500">
                {offer.agency || offer.seller}
                {offer.agency && ' · biuro nieruchomości'}
              </span>
              <a
                href={offer.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-pine-900 px-4 text-sm font-bold text-white"
              >
                {offer.portal} ↗
              </a>
            </div>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="rounded-2xl border border-moss-200 bg-white p-6 text-center text-moss-500">
            Żadna oferta nie pasuje do filtra.
          </li>
        )}
      </ul>
      <div className="mt-2 hidden overflow-x-auto rounded-2xl border border-moss-200 bg-white md:block">
        <table data-testid="offers-table" className="min-w-full text-sm">
          <thead className="bg-moss-100 text-left text-[13px] text-moss-600">
            <tr>
              <th scope="col" className="px-3 py-3 font-semibold">Miejscowość</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">Działka</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">Cena</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">Za m²</th>
              <th scope="col" className="px-3 py-3 font-semibold">Budżet</th>
              <th scope="col" className="px-3 py-3 font-semibold">Podstawa zabudowy</th>
              <th scope="col" className="hidden px-3 py-3 font-semibold md:table-cell">Sprzedający</th>
              <th scope="col" className="px-3 py-3 font-semibold">Ogłoszenie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-moss-100">
            {rows.map((offer) => (
              <tr key={offer.url} data-testid="offer-row" className="align-top">
                <td className="px-3 py-3">
                  <button
                    type="button"
                    disabled={!offer.place}
                    onClick={() => offer.place && onSelectPlace(offer.place.key)}
                    className="cursor-pointer text-left text-[15px] font-bold text-pine-950 hover:underline disabled:no-underline"
                    title="Pokaż miejscowość na mapie"
                  >
                    {favourites.includes(offer.village) && <span title="Twój faworyt" className="mr-1 text-poppy-600">★</span>}
                    {offer.village}
                  </button>
                  <div className="text-[13px] text-moss-500">
                    gmina {offer.gmina}
                    {offer.place?.rank != null && ` · ${offer.place.rank}. w rankingu`}
                  </div>
                  {offer.notes && <div className="mt-0.5 max-w-sm text-[13px] text-moss-500">{offer.notes}</div>}
                </td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatNumber(offer.area)} m²</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatZloty(offer.price)}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatPrice(offer.pricePerM2)}</td>
                <td data-testid="offer-budget" className="px-3 py-3">
                  <BudgetBadge status={offer.budget} />
                </td>
                <td className="px-3 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ring-1 ring-inset ${planningBadge(offer.planning)}`}>
                    {offer.planning}
                  </span>
                  {offer.utilities !== 'brak informacji' && <div className="mt-1 max-w-48 text-[13px] text-moss-500">{offer.utilities}</div>}
                </td>
                <td className="hidden px-3 py-3 md:table-cell">
                  {offer.agencyUrl
                    ? <a href={offer.agencyUrl} target="_blank" rel="noopener noreferrer" className="text-pine-700 hover:underline">{offer.agency}</a>
                    : (offer.agency || offer.seller)}
                  {offer.agency && <div className="text-[13px] text-moss-500">biuro nieruchomości</div>}
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <a href={offer.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-full bg-pine-900 px-3.5 font-bold text-white transition-colors hover:bg-pine-700">
                    {offer.portal} ↗
                  </a>
                  <div data-testid="offer-source" className="mt-1 text-[13px] text-moss-500">
                    {offer.source === 'portal' ? 'sprawdzone na stronie ogłoszenia' : 'z wyszukiwarki'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-moss-500">Żadna oferta nie pasuje do filtra.</p>}
      </div>
    </div>
  )
}

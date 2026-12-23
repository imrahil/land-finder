import type { FeatureCollection } from 'geojson'
import { PAGES, routeHref, type Page } from '../lib/routes'
import type { BudgetFilter, Params, Place } from '../types'
import { HeroMap } from './HeroMap'
import { PageIcon } from './icons'

/** Brand and subpages at the top; it sticks on wider screens, phones get the bottom bar instead. */
export function TopBar({ page, params }: { page: Page, params: Params | null }) {
  return (
    <header className="z-[1100] bg-pine-900 text-white sm:sticky sm:top-0">
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:min-h-16 sm:flex-nowrap sm:px-6">
        <a href={routeHref('podsumowanie')} className="flex items-center gap-2.5 text-[15px] font-bold whitespace-nowrap sm:text-base sm:font-stretch-expanded">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
            <path d="M2 6 14 2l8 14-14 6z" className="fill-canola-400" />
            <path d="M8 4l8.5 14.600M4.5 13l13.5-5" className="stroke-pine-900" strokeWidth="1.6" />
          </svg>
          <span className="sm:hidden lg:inline">Działka pod Bydgoszczą</span>
        </a>
        <nav aria-label="Podstrony" className="hidden sm:ml-auto sm:flex sm:gap-1">
          {PAGES.map((item) => (
            <a
              key={item.id}
              href={routeHref(item.id)}
              aria-current={item.id === page ? 'page' : undefined}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                item.id === page ? 'bg-canola-400 text-pine-950' : 'text-pine-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
        {params && page !== 'podsumowanie' && (
          <span data-testid="budget" className="ml-auto text-[13px] whitespace-nowrap text-pine-200 sm:ml-0 sm:hidden sm:text-sm xl:inline">
            Budżet: ok. {params.budzet_zl_m2} zł/m²
          </span>
        )}
      </div>
    </header>
  )
}

interface HeroProps {
  params: Params
  places: Place[]
  layers: FeatureCollection
  counts: Record<BudgetFilter, number>
  gminaCount: number
  onSelect: (key: string) => void
}

/** The start page opening: the question, how many villages fit the budget, and where they are. */
export function Hero({ params, places, layers, counts, gminaCount, onSelect }: HeroProps) {
  return (
    <div className="overflow-hidden bg-pine-900 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 gap-y-6 px-4 pt-6 pb-10 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:py-10">
        <div className="relative z-10">
          <h1 className="text-[2.125rem] leading-[1.05] font-extrabold tracking-tight text-balance font-stretch-expanded lg:text-[3.25rem]">
            Gdzie kupić działkę pod Bydgoszczą?
          </h1>
          <p className="mt-5 flex items-center gap-4">
            <span className="text-7xl leading-none font-extrabold tracking-tighter text-canola-400 font-stretch-expanded lg:text-8xl">{counts.fits}</span>
            <span className="max-w-56 text-lg leading-snug font-semibold">
              z {counts.all} miejscowości mieści się w budżecie
            </span>
          </p>
          <p className="mt-5 max-w-xl text-base text-pine-100 lg:text-lg">
            Ranking miejscowości w {gminaCount} gminach wokół miasta: cena, hałas od dróg, kolei i samolotów, ryzyko powodzi, dojazd
            do centrum i na lotnisko oraz rzeczy, o których łatwo nie wiedzieć przed zakupem.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={routeHref('ranking')} className="inline-flex min-h-12 items-center rounded-full bg-canola-400 px-6 font-bold text-pine-950 transition-colors hover:bg-canola-300">
              Zobacz ranking
            </a>
            <a href={routeHref('mapa')} className="inline-flex min-h-12 items-center rounded-full px-6 font-bold ring-2 ring-white/40 transition-colors ring-inset hover:bg-white/10">
              Otwórz mapę
            </a>
          </div>
          <p className="mt-5 text-sm text-pine-200">
            <span data-testid="budget">Budżet: ok. {params.budzet_zl_m2} zł/m²</span> · Stan danych: {params.stan_na}
          </p>
        </div>
        <div className="mx-auto w-full max-w-xl md:max-w-none">
          <HeroMap places={places} layers={layers} favourites={params.ulubione} onSelect={onSelect} />
          <ul className="relative mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-pine-100 md:justify-center">
            <LegendItem dot="bg-canola-400">w budżecie</LegendItem>
            <LegendItem dot="ring-2 ring-canola-400 ring-inset">na granicy</LegendItem>
            <LegendItem dot="bg-pine-400">ponad budżet</LegendItem>
            <LegendItem dot="bg-poppy-500">Twoi faworyci</LegendItem>
          </ul>
        </div>
      </div>
    </div>
  )
}

function LegendItem({ dot, children }: { dot: string, children: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`size-3 rounded-full ${dot}`} />
      {children}
    </li>
  )
}

/** Thumb-reachable subpage bar fixed to the bottom of the screen on phones. */
export function BottomNav({ page }: { page: Page }) {
  return (
    <nav
      aria-label="Podstrony"
      data-testid="bottom-nav"
      className="fixed inset-x-0 bottom-0 z-[1100] border-t border-moss-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <div className="grid grid-cols-6">
        {PAGES.map((item) => (
          <a
            key={item.id}
            href={routeHref(item.id)}
            aria-current={item.id === page ? 'page' : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${item.id === page ? 'text-pine-900' : 'text-moss-500'}`}
          >
            <span className={`rounded-full px-3.5 py-0.5 transition-colors ${item.id === page ? 'bg-canola-400' : ''}`}>
              <PageIcon page={item.id} />
            </span>
            {item.shortLabel}
          </a>
        ))}
      </div>
    </nav>
  )
}

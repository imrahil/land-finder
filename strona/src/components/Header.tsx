import { PAGES, routeHref, type Page } from '../lib/routes'
import type { Params } from '../types'

interface HeaderProps {
  params: Params | null
  rankedCount: number | null
  gminaCount: number | null
  /** On subpages the header shrinks to one line, so the content starts sooner on a phone. */
  compact: boolean
}

export function Header({ params, rankedCount, gminaCount, compact }: HeaderProps) {
  if (compact) {
    return (
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-6">
          <a href={routeHref('podsumowanie')} className="font-bold tracking-tight text-slate-900">
            Działka pod Bydgoszczą
          </a>
          {params && (
            <span data-testid="budget" className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/20">
              Budżet: ok. {params.budzet_zl_m2} zł/m²
            </span>
          )}
          {params && <span className="text-xs text-slate-500">Stan danych: {params.stan_na}</span>}
        </div>
      </header>
    )
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase sm:text-sm">Działka budowlana · Bydgoszcz i okolice</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">Gdzie kupić działkę pod Bydgoszczą?</h1>
        <p className="mt-3 max-w-3xl text-base text-slate-600 sm:text-lg">
          {rankedCount != null && gminaCount != null
            ? `Ranking ${rankedCount} miejscowości w ${gminaCount} gminach wokół miasta: `
            : 'Ranking miejscowości wokół miasta: '}
          cena, hałas od dróg, kolei i samolotów, ryzyko powodzi, dojazd do centrum i na lotnisko oraz rzeczy,
          o których łatwo nie wiedzieć przed zakupem.
        </p>
        {params && (
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span data-testid="budget" className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-800 ring-1 ring-emerald-600/20">
              Budżet: ok. {params.budzet_zl_m2} zł/m²
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">Stan danych: {params.stan_na}</span>
          </div>
        )}
      </div>
    </header>
  )
}

/** Subpage tabs under the header on wider screens; phones get the bottom bar instead. */
export function Nav({ page }: { page: Page }) {
  return (
    <nav aria-label="Podstrony" className="sticky top-0 z-[1100] hidden border-b border-slate-200 bg-white/90 backdrop-blur sm:block">
      <div className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6">
        {PAGES.map((item) => (
          <a
            key={item.id}
            href={routeHref(item.id)}
            aria-current={item.id === page ? 'page' : undefined}
            className={`border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap ${
              item.id === page
                ? 'border-emerald-600 text-slate-900'
                : 'border-transparent text-slate-600 hover:border-emerald-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  )
}

/** Thumb-reachable subpage bar fixed to the bottom of the screen on phones. */
export function BottomNav({ page }: { page: Page }) {
  return (
    <nav
      aria-label="Podstrony"
      data-testid="bottom-nav"
      className="fixed inset-x-0 bottom-0 z-[1100] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <div className="grid grid-cols-6">
        {PAGES.map((item) => (
          <a
            key={item.id}
            href={routeHref(item.id)}
            aria-current={item.id === page ? 'page' : undefined}
            className={`flex min-h-14 items-center justify-center px-0.5 text-[11px] font-medium ${
              item.id === page ? 'text-emerald-700 shadow-[inset_0_2px_0_0_var(--color-emerald-600)]' : 'text-slate-600'
            }`}
          >
            {item.shortLabel}
          </a>
        ))}
      </div>
    </nav>
  )
}

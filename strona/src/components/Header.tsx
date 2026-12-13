import type { Params } from '../types'

interface HeaderProps {
  params: Params | null
  rankedCount: number | null
  gminaCount: number | null
}

export function Header({ params, rankedCount, gminaCount }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Działka budowlana · Bydgoszcz i okolice</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Gdzie kupić działkę pod Bydgoszczą?</h1>
        <p className="mt-3 max-w-3xl text-lg text-slate-600">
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

const LINKS = [
  ['podsumowanie', 'Podsumowanie'],
  ['mapa', 'Mapa'],
  ['ranking', 'Ranking'],
  ['oferty', 'Oferty'],
  ['raport', 'Raport'],
  ['dane', 'Dane'],
] as const

export function Nav() {
  return (
    <nav aria-label="Sekcje" className="sticky top-0 z-[1100] border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
        {LINKS.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-sm font-medium text-slate-600 hover:border-emerald-600 hover:text-slate-900"
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DataFiles } from './components/DataFiles'
import { Footer } from './components/Footer'
import { BottomNav, Hero, TopBar } from './components/Header'
import { PageIcon } from './components/icons'
import { MapLegend, MapView } from './components/MapView'
import { Offers } from './components/Offers'
import { RankingTable } from './components/RankingTable'
import { Report } from './components/Report'
import { Summary } from './components/Summary'
import { BudgetFilterControl, Section } from './components/ui'
import { useRoute } from './hooks/useRoute'
import { useSiteData } from './hooks/useSiteData'
import { matchesBudget } from './lib/places'
import { PAGES, routeHref } from './lib/routes'
import type { BudgetFilter, Selection } from './types'

export function App() {
  const state = useSiteData()
  const data = state.status === 'ready' ? state.data : null
  const route = useRoute()
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all')
  const [selection, setSelection] = useState<Selection | null>(null)
  const ranked = useMemo(() => data?.places.filter((place) => place.ranked) ?? [], [data])
  const counts = useMemo(() => ({
    all: ranked.length,
    fits: ranked.filter((place) => matchesBudget(place, 'fits')).length,
    upToBorderline: ranked.filter((place) => matchesBudget(place, 'upToBorderline')).length,
  }), [ranked])

  // A new subpage starts at the top; a report heading link lands on that heading.
  useEffect(() => {
    const label = PAGES.find((page) => page.id === route.page)?.label

    document.title = route.page === 'podsumowanie'
      ? 'Działka pod Bydgoszczą: gdzie szukać?'
      : `${label} · Działka pod Bydgoszczą`

    if (!data) {
      return
    }

    if (route.anchor) {
      document.getElementById(route.anchor)?.scrollIntoView({ block: 'start' })
    } else {
      window.scrollTo({ top: 0 })
    }
  }, [route, data])

  // From the ranking, offers or summary: open the map subpage on that place,
  // widening the filter if it would hide it.
  const selectFromList = useCallback((key: string) => {
    const place = data?.places.find((candidate) => candidate.key === key)

    if (place && !matchesBudget(place, budgetFilter)) {
      setBudgetFilter('all')
    }

    setSelection({ key, from: 'list' })
    window.location.hash = routeHref('mapa')
  }, [data, budgetFilter])

  const selectFromMap = useCallback((key: string) => {
    setSelection({ key, from: 'map' })
  }, [])

  return (
    <div className="min-h-screen">
      <TopBar page={route.page} params={data?.params ?? null} />
      <main className="min-h-[70vh]">
        {state.status === 'loading' && <p className="py-16 text-center text-moss-500">Wczytuję dane…</p>}
        {state.status === 'error' && (
          <p role="alert" className="mx-auto my-10 max-w-3xl rounded-2xl bg-rose-50 p-4 text-rose-800">
            Nie udało się wczytać danych: {state.message}
          </p>
        )}
        {data && route.page === 'podsumowanie' && (
          <>
            <Hero
              params={data.params}
              places={data.places}
              layers={data.layers}
              counts={counts}
              gminaCount={new Set(ranked.map((place) => place.gmina)).size}
              onSelect={selectFromList}
            />
            <section id="podsumowanie" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12">
              <h2 className="text-3xl font-extrabold tracking-tight text-pine-900 font-stretch-expanded sm:text-4xl">Podsumowanie</h2>
              <p className="mt-2 mb-5 max-w-3xl text-moss-600 sm:mb-6">
                Najlepsze miejscowości w budżecie i Twoi faworyci. Słupki to oceny cząstkowe 0–100, więcej znaczy lepiej.
                Dotknij miejscowości, żeby zobaczyć ją na mapie.
              </p>
              <Summary places={data.places} params={data.params} report={data.report} onSelect={selectFromList} />
            </section>
            <nav aria-label="Przejdź do" className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 pb-10 sm:gap-4 sm:px-6 sm:pb-16 lg:grid-cols-4">
              <PageCard page="mapa" title="Mapa" hint="Miejscowości w kolorach oceny" />
              <PageCard page="ranking" title="Ranking" hint={`${ranked.length} miejscowości, filtry i sortowanie`} />
              <PageCard page="oferty" title="Oferty" hint={`${data.offers.length} sprawdzonych ogłoszeń`} />
              <PageCard page="raport" title="Raport" hint="Cała analiza ze spisem treści" />
            </nav>
          </>
        )}
        {data && route.page === 'mapa' && (
          <Section
            id="mapa"
            title="Mapa"
            description="Kolor kropki to ocena łączna, obwódka pokazuje cenę wobec budżetu. Dotknij kropki, żeby zobaczyć szczegóły."
          >
            <div className="mb-3">
              <BudgetFilterControl value={budgetFilter} onChange={setBudgetFilter} counts={counts} />
            </div>
            <MapView
              places={data.places}
              layers={data.layers}
              favourites={data.params.ulubione}
              budgetFilter={budgetFilter}
              selection={selection}
              onSelect={selectFromMap}
            />
            <MapLegend params={data.params} />
          </Section>
        )}
        {data && route.page === 'ranking' && (
          <Section
            id="ranking"
            title="Ranking"
            description="Ocena łączna 0–100: cena 25 %, hałas 25 %, dojazd 25 %, woda i teren 15 %, inne uciążliwości 10 %. Dotknij miejscowości, żeby zobaczyć ją na mapie."
          >
            <RankingTable
              places={data.places}
              favourites={data.params.ulubione}
              budgetFilter={budgetFilter}
              onBudgetFilterChange={setBudgetFilter}
              counts={counts}
              selectedKey={selection?.key ?? null}
              onSelect={selectFromList}
            />
          </Section>
        )}
        {data && route.page === 'oferty' && (
          <Section
            id="oferty"
            title="Oferty"
            description="Wybrane ogłoszenia działek w miejscowościach z czołówki rankingu i w okolicy Twoich faworytów. Cena za m² liczona z ceny i powierzchni z ogłoszenia. Dotknij miejscowości, żeby zobaczyć ją na mapie."
          >
            <Offers
              offers={data.offers}
              favourites={data.params.ulubione}
              budgetFilter={budgetFilter}
              onBudgetFilterChange={setBudgetFilter}
              onSelectPlace={selectFromList}
            />
          </Section>
        )}
        {data && route.page === 'raport' && (
          <Section id="raport" title="Raport">
            <Report markdown={data.report} />
          </Section>
        )}
        {data && route.page === 'dane' && (
          <Section id="dane" title="Dane do pobrania" description="Pliki, z których zbudowano tę stronę, w wersji z gałęzi main.">
            <DataFiles files={data.files} />
          </Section>
        )}
      </main>
      <Footer params={data?.params ?? null} />
      <BottomNav page={route.page} />
    </div>
  )
}

function PageCard({ page, title, hint }: { page: 'mapa' | 'ranking' | 'oferty' | 'raport', title: string, hint: string }) {
  return (
    <a
      href={routeHref(page)}
      className="group rounded-3xl bg-moss-100 p-4 text-pine-950 transition-colors hover:bg-canola-400 active:bg-canola-400 sm:p-5"
    >
      <PageIcon page={page} className="mb-6 size-9 text-pine-700 group-hover:text-pine-950" />
      <span className="block text-lg font-extrabold font-stretch-expanded">{title} →</span>
      <span className="mt-1 block text-sm text-moss-600 group-hover:text-pine-950">{hint}</span>
    </a>
  )
}

import { useCallback, useMemo, useState } from 'react'
import { DataFiles } from './components/DataFiles'
import { Footer } from './components/Footer'
import { Header, Nav } from './components/Header'
import { MapLegend, MapView } from './components/MapView'
import { Offers } from './components/Offers'
import { RankingTable } from './components/RankingTable'
import { Report } from './components/Report'
import { Summary } from './components/Summary'
import { BudgetFilterControl, Section } from './components/ui'
import { useSiteData } from './hooks/useSiteData'
import { matchesBudget } from './lib/places'
import type { BudgetFilter, Selection } from './types'

export function App() {
  const state = useSiteData()
  const data = state.status === 'ready' ? state.data : null
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all')
  const [selection, setSelection] = useState<Selection | null>(null)
  const ranked = useMemo(() => data?.places.filter((place) => place.ranked) ?? [], [data])
  const counts = useMemo(() => ({
    all: ranked.length,
    fits: ranked.filter((place) => matchesBudget(place, 'fits')).length,
    upToBorderline: ranked.filter((place) => matchesBudget(place, 'upToBorderline')).length,
  }), [ranked])

  // From the ranking or the summary: show the place on the map, widening the filter if it hides it.
  const selectFromList = useCallback((key: string) => {
    const place = data?.places.find((candidate) => candidate.key === key)

    if (place && !matchesBudget(place, budgetFilter)) {
      setBudgetFilter('all')
    }

    setSelection({ key, from: 'list' })
    document.getElementById('mapa')?.scrollIntoView({ block: 'start' })
  }, [data, budgetFilter])

  const selectFromMap = useCallback((key: string) => {
    setSelection({ key, from: 'map' })
  }, [])

  return (
    <div className="min-h-screen">
      <Header
        params={data?.params ?? null}
        rankedCount={data ? ranked.length : null}
        gminaCount={data ? new Set(ranked.map((place) => place.gmina)).size : null}
      />
      <Nav />
      <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        {state.status === 'loading' && <p className="py-16 text-center text-slate-500">Wczytuję dane…</p>}
        {state.status === 'error' && (
          <p role="alert" className="my-10 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
            Nie udało się wczytać danych: {state.message}
          </p>
        )}
        {data && (
          <>
            <Section id="podsumowanie" title="Podsumowanie" description="Najlepsze miejscowości w budżecie i Twoi faworyci. Kliknij miejscowość, żeby zobaczyć ją na mapie.">
              <Summary places={data.places} params={data.params} report={data.report} onSelect={selectFromList} />
            </Section>
            <Section
              id="mapa"
              title="Mapa"
              description="Kolor kropki to ocena łączna, obwódka pokazuje cenę wobec budżetu. Kliknij kropkę, żeby zobaczyć szczegóły."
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
            <Section
              id="ranking"
              title="Ranking"
              description="Ocena łączna 0–100: cena 25 %, hałas 25 %, dojazd 25 %, woda i teren 15 %, inne uciążliwości 10 %. Kliknij nagłówek kolumny, żeby posortować."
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
            <Section
              id="oferty"
              title="Oferty"
              description="Wybrane ogłoszenia działek w miejscowościach z czołówki rankingu i w okolicy Twoich faworytów. Cena za m² liczona z ceny i powierzchni z ogłoszenia. Kliknij miejscowość, żeby zobaczyć ją na mapie."
            >
              <Offers
                offers={data.offers}
                favourites={data.params.ulubione}
                budgetFilter={budgetFilter}
                onBudgetFilterChange={setBudgetFilter}
                onSelectPlace={selectFromList}
              />
            </Section>
            <Section id="raport" title="Raport">
              <Report markdown={data.report} />
            </Section>
            <Section id="dane" title="Dane do pobrania" description="Pliki, z których zbudowano tę stronę, w wersji z gałęzi main.">
              <DataFiles files={data.files} />
            </Section>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

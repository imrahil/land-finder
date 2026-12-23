# Strona www raportu

Statyczna strona z wynikami analizy, podzielona na podstrony (adresy z `#`, np. `#/oferty`,
`#/raport/zrodla`, więc GitHub Pages nie potrzebuje przekierowań; stare linki w rodzaju `#ranking`
i `#zrodla` dalej działają). Na telefonie podstrony przełącza pasek na dole ekranu, a ranking
i oferty pokazują się jako karty zamiast szerokich tabel:

- **podsumowanie** (`#/`): schemat okolicy narysowany z danych (miejscowości według budżetu, drogi ekspresowe,
  lotnisko; kropka otwiera miejscowość na mapie), najlepsze miejscowości w budżecie, te na granicy budżetu i Twoi faworyci, plus
  „W skrócie” z raportu,
- **mapa** (`#/mapa`, Leaflet i OpenStreetMap): miejscowości w kolorach oceny, z obwódką pokazującą cenę wobec
  budżetu, oraz warstwy: drogi ekspresowe (także w budowie), linie WN, wiatraki i korytarze lotniska,
- **ranking** (`#/ranking`) z filtrem budżetu, wyborem gminy, wyszukiwaniem i sortowaniem po każdej kolumnie,
- **oferty** (`#/oferty`): wybrane ogłoszenia z `dane/oferty.csv` z ceną za m², oceną wobec budżetu, podstawą
  zabudowy, biurem i linkiem do ogłoszenia,
- **cały raport** (`#/raport`) ze spisem treści,
- **pliki danych** (`#/dane`) do pobrania.

**Adres:** https://imrahil.github.io/land-finder/. Strona działa po jednorazowym włączeniu GitHub Pages
w repozytorium: *Settings → Pages → Build and deployment → Source: GitHub Actions*.

## Skąd strona bierze dane

Strona nie ma własnej kopii danych. Przed `npm run dev`, `npm run build` i `npm run e2e` skrypt
[`scripts/kopiuj-dane.mjs`](scripts/kopiuj-dane.mjs) kopiuje pliki z katalogu głównego repozytorium:

| Skąd | Dokąd | Do czego |
|---|---|---|
| `RAPORT.md` | `public/RAPORT.md` | raport i „W skrócie” w podsumowaniu |
| `dane/*.csv`, `*.geojson`, `*.json`, `README.md` | `public/dane/` | ranking, oferty, mapa, budżet i pliki do pobrania |

Skrypt zapisuje też `public/dane/pliki.json`, czyli listę plików do pobrania. Skopiowane pliki nie
trafiają do gita (`.gitignore`). Jeśli brakuje `RAPORT.md` albo plików, z których strona korzysta
(`ranking.csv`, `parametry.json`, `warstwy.geojson`), skrypt przerywa build.

## Publikacja

Każdy push na `main` uruchamia [`deploy.yml`](../.github/workflows/deploy.yml). Najpierw idzie
[`ci.yml`](../.github/workflows/ci.yml): lint, testy jednostkowe, build, testy e2e oraz sprawdzenie, czy
`dane/` zgadza się z wynikiem `skrypty/03_ocena.py`. Potem `npm run build` i wysyłka `dist/` na GitHub
Pages. Pull requesty przechodzą te same testy.

## Praca lokalna

Potrzebny Node 22 lub nowszy (w CI: 24).

```sh
npm ci
npm run dev        # serwer deweloperski
npm run lint       # ESLint (npm run lint:fix poprawia prawie wszystko sam)
npm test           # Vitest: logika w src/lib i sprawdzenie prawdziwych plików z dane/
npm run build      # sprawdzenie typów i build do dist/
npm run e2e        # Playwright na buildzie produkcyjnym (raz wcześniej: npx playwright install chromium)
```

## Budowa

- Wygląd: kolory i krój pisma są w `@theme` w `src/index.css`. `pine` (ciemna zieleń) to tło, `canola` (żółty
  rzepak) oznacza „w budżecie” i elementy aktywne, `poppy` (czerwień maku) faworytów, a `moss` to odcienie
  neutralne. Krój Mona Sans jest w paczce npm, więc strona nie pobiera czcionek z zewnątrz. Kolory oceny
  (`src/lib/colors.ts`) są takie same jak na mapie GitHuba. Animacje wyłącza ustawienie „ogranicz ruch”.
- `src/lib/schematic.ts` przelicza współrzędne i warstwy na schemat ze strony startowej
  (`src/components/HeroMap.tsx`).
- `src/hooks/useSiteData.ts` wczytuje raport i dane, `src/hooks/useRoute.ts` czyta podstronę
  z adresu (`#/...`), a `src/lib/routes.ts` opisuje podstrony i ich adresy.
- `src/lib/` to logika z testami: CSV (`csv.ts`), miejscowości, filtry i sortowanie (`places.ts`),
  oferty z ceną za m² i budżetem (`offers.ts`),
  raport z Markdownu z identyfikatorami nagłówków i spisem treści (`report.ts`), formaty liczb
  (`format.ts`), kolory ocen (`colors.ts`, te same progi co mapa GeoJSON na GitHubie) i dymki mapy
  (`popup.ts`).
- `src/components/` to sekcje strony: `Summary`, `MapView`, `RankingTable`, `Offers`, `Report`
  i `DataFiles`.
- Strona ma znacznik `noindex`, bo to osobista analiza z budżetem: wyszukiwarki nie powinny jej
  indeksować. To jednak nie ukrywa strony przed kimś, kto zna adres.

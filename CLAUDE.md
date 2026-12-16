# CLAUDE.md

Wytyczne właściciela repozytorium. Repozytorium pomaga wybrać okolicę na działkę budowlaną pod
Bydgoszczą: wnioski są w `RAPORT.md`, dane w `dane/`, obliczenia w `skrypty/`.

## Cel

Chcę w przyszłości kupić działkę budowlaną w okolicach Bydgoszczy. Szukam rejonu najkorzystniejszego
pod względem:

1. **ceny** (w odniesieniu do budżetu, niżej),
2. **hałasu** od dróg i samolotów (także od kolei; lotnisko Bydgoszcz, BZG),
3. **strefy zalewowej** (także podtopień, wody gruntowej i skarp),
4. **dojazdu** do Bydgoszczy (centrum) i na lotnisko,
5. **rzeczy, o których jeszcze nie wiem**: ryzyk planistycznych, prawnych, środowiskowych i kosztowych,
   które łatwo przeoczyć przed zakupem. Wskazuj je z własnej inicjatywy.

## Budżet i powierzchnia

* Ok. **100 zł za m²** działki (stan na grudzień 2026).
* Interesują mnie tylko działki o powierzchni **ok. 800–1500 m²**. Ogłoszeń spoza tego zakresu
  nie dopisuj do `dane/oferty.csv` i nie zgłaszaj w raporcie dziennym, chyba że większą działkę da
  się kupić w części mieszczącej się w zakresie (wtedy podaj powierzchnię i cenę tej części).
* Przy każdej polecanej miejscowości podawaj cenę w zł/m² i to, czy mieści się w budżecie. Droższe
  miejsca pokazuj tylko z wyraźną informacją, o ile przekraczają budżet.
* W `skrypty/03_ocena.py` budżet to `BUDZET_ZL_M2`: typowa cena do 110 zł/m² „mieści się”,
  111–130 zł/m² jest „na granicy”, wyżej „ponad budżet”.

## Moi faworyci

* **Strzelce Górne**: gmina Dobrcz, powiat bydgoski, na północ od Bydgoszczy (ok. 14 km od centrum,
  na północ od Fordonu). Prawidłowa nazwa to „Strzelce Górne”. Zapisuj ją dokładnie tak, z polskimi
  znakami, także w zdaniach (np. „wieś Strzelce Górne”, „w miejscowości Strzelce Górne”). Nie myl jej
  z sąsiednią wsią Strzelce Dolne.
* **Smerzyn**: gmina Łabiszyn, powiat żniński, na południe od Bydgoszczy. Ulubione działki: dwie
  sąsiednie działki biura TARA z Żnina, 409/34 (1042 m²) i 409/35 (974 m²) w obrębie Załachowo,
  z pozwoleniem na budowę (`dane/oferty.csv`, `dane/dzialki.csv`).
* Faworytów zawsze porównuj z najlepszymi miejscowościami w budżecie.

## Forma wyników

* Pisz po polsku.
* Używaj jednostek metrycznych (m, km, m², ha, zł/m², °C).
* Wyniki zapisuj w repozytorium: wnioski w `RAPORT.md` (skrót w `README.md`), liczby w `dane/`
  (opis kolumn w `dane/README.md`), obliczenia w `skrypty/`.
* Podawaj źródła (linki) i datę stanu danych. Odróżniaj dane od szacunków i przybliżeń.

## Dane i skrypty

* Nowe ceny dopisuj do `dane/ceny_miejscowosci.csv` (typowa cena i źródła), statusy planów ogólnych
  do `dane/plany_ogolne.csv`. Potem uruchom `python3 skrypty/03_ocena.py dane` (ranking,
  `dane/ranking.csv`, mapa `dane/miejscowosci.geojson`).
* Ciekawe ogłoszenia dopisuj do `dane/oferty.csv` (link, cena, powierzchnia, podstawa zabudowy,
  sprzedający, data sprawdzenia; kolumny w `dane/README.md`). Otodom sprawdzaj w przeglądarce
  jak zwykły odwiedzający (test 16.12.2026: wyniki i ogłoszenia wczytują się bez blokady i konta),
  w małej skali: miejscowości faworytów i najlepsze w budżecie, bez masowego pobierania i bez
  obchodzenia ewentualnych blokad czy wyzwań (403, CAPTCHA). Real Estate API grupy OLX służy tylko
  do wystawiania własnych ogłoszeń. Ogłoszeń znanych tylko z wyników wyszukiwarki nie dopisuj, bo
  szybko się dezaktualizują (13.12.2026 większość była już nieaktualna albo w archiwum). Ogłoszenie
  znalezione na Otodom dopisz dopiero wtedy, gdy sprawdzisz je na innym portalu (Adresowo,
  Domiporta) albo na stronie biura, i zapisz to w kolumnie `zrodlo`; jeśli nie da się go tak
  zweryfikować, zgłoś je właścicielowi w raporcie dziennym zamiast dopisywać. Przy każdej aktualizacji sprawdzaj, czy ogłoszenia są jeszcze
  aktywne (Adresowo: „Ogłoszenie usunięte” albo „wstrzymane”, Domiporta: archiwum), a nieaktywne
  usuwaj. Przy ogłoszeniu biura sprawdzaj
  też biuro (siedziba, staż, umowa pośrednictwa, prowizja), jak w punkcie 6 raportu.
* Konkretne działki sprawdzaj skryptem `skrypty/04_dzialka.py dane ilustracje <identyfikatory działek>`
  (granice, wysokość, odległości, GESUT, MPZP, mapy ISOK; wyniki w `dane/dzialki.csv`, ortofotomapy
  w `ilustracje/`). Hosty usług są w nagłówku skryptu. Overpass API nie działa przez proxy środowiska
  w chmurze, dlatego skrypt mierzy odległości na kafelkach OSM.
* `skrypty/02_analiza.py` liczy wskaźniki przestrzenne. Potrzebuje danych Overture Maps
  (`skrypty/01_pobierz_overture.py`) i kafli Copernicus DEM GLO-30 (komendy w `README.md`).
* Po zmianie danych, wag albo budżetu zaktualizuj tabele i wnioski w `RAPORT.md` i `README.md`.
* W CI (`.github/workflows/ci.yml`) job `data` uruchamia `03_ocena.py` i sprawdza, że `dane/` się nie
  zmienia: wyniki skryptu zawsze commituj razem z danymi wejściowymi.

## Strona www

* Kod strony jest w `strona/`: React + Vite + TypeScript + Tailwind 4, mapa Leaflet. Konfiguracja
  i styl jak w innych repozytoriach właściciela (np. hex-lights, dice-and-digits). Strona ma
  podstrony pod adresami z `#` (`#/`, `#/mapa`, `#/ranking`, `#/oferty`, `#/raport`, `#/dane`;
  nagłówki raportu jako `#/raport/<nagłówek>`), na telefonie z paskiem nawigacji na dole ekranu
  i kartami zamiast tabel w rankingu i ofertach.
* Strona nie ma własnej kopii danych: `strona/scripts/kopiuj-dane.mjs` kopiuje `RAPORT.md`, `dane/`
  i `ilustracje/` (obrazki z raportu) do `strona/public/` przed `npm run dev`, `build` i `e2e`. Strona czyta `dane/ranking.csv`
  (`src/lib/places.ts`), `dane/oferty.csv` (`src/lib/offers.ts`), `dane/parametry.json`,
  `dane/warstwy.geojson` i `RAPORT.md`. Po zmianie
  kolumn albo nagłówków raportu popraw stronę: test `src/lib/data.test.ts` sprawdza prawdziwe pliki.
* Polecenia w `strona/`: `npm ci`, `npm run dev`, `npm run lint` (`npm run lint:fix`), `npm test`,
  `npm run build`, `npm run e2e`. Przed zakończeniem pracy uruchom lint, testy i build, a przy zmianach
  komponentów także e2e.
* Styl kodu wymusza `strona/eslint.config.js`: klamry przy każdym `if`/`for`, puste linie między krokami,
  bez średników, pojedyncze cudzysłowy. Eksporty nazwane, logika w `src/lib/` (z testami Vitest),
  komponenty w `src/components/`, hooki w `src/hooks/`, wspólne typy w `src/types.ts`. Teksty na stronie
  po polsku.
* Przed mergem podbij `version` w `strona/package.json` (widać ją w stopce strony).
* Publikacja: push na `main` → `.github/workflows/deploy.yml` (najpierw `ci.yml`: lint, testy, e2e,
  build, aktualność `dane/`) → GitHub Pages: https://imrahil.github.io/land-finder/

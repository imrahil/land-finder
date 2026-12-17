# Baza danych i przetwarzanie danych — projekt

Status: **propozycja, wersja 2** (17.12.2026). Nic z tego dokumentu nie jest jeszcze wdrożone.
Obecny system (CSV i GeoJSON w repozytorium, skrypty Pythona, strona statyczna) działa dalej.

## Zmiany po przeglądzie wersji 1

* **Repozytorium jest publiczne**, nie prywatne (sprawdzone w API GitHuba 17.12.2026). Na darmowym
  koncie zmiana na prywatne wyłącza GitHub Pages (szczegóły w punkcie „Prywatność”).
* **Token D1 obejmuje wszystkie bazy D1 na koncie.** Uprawnienia „D1 Read” i „D1 Edit” są
  uprawnieniami konta, bez wyboru jednej bazy. Token R2 („Object Read & Write”) da się ograniczyć
  do wybranych bucketów.
* **Schemat dopasowany do danych:** wartości `brak` i `pozwolenie na budowę` w `podstawa_zabudowy`,
  status `wstrzymane` (Adresowo), kolumna `biuro_profil`, tabela `ceny_gminy`, pełny identyfikator
  działki (`041904_5.0016.409/34`) zamiast samego numeru (`409/34` powtarza się w wielu obrębach).
* **Bez `CHECK` 800–1500 m².** Zasada mówi „ok. 800–1500 m²” i ma wyjątek (część większej działki),
  więc zakres filtruje widok, a nie ograniczenie tabeli.
* **Źródła tylko oficjalne** (dokumentacja Cloudflare, GitHuba i DuckDB). Ceny MotherDuck i Supabase
  usunięte, bo nie udało się ich sprawdzić u źródła.
* **Nowa kolejność:** najpierw historia ogłoszeń bez serwera (`dane/obserwacje.csv` i DuckDB),
  potem R2 z Parquet dla dużych danych, D1 dopiero wtedy, gdy będzie potrzebne.
  Usunięty też niepotwierdzony zarzut, że D1 wykonuje zapytania szeregowo.

## Po co zmiana

Dane w `dane/` są małe (ok. 300 KB: 122 miejscowości, 49 ogłoszeń), więc problemem nie jest skala,
tylko historia i kontrola poprawności:

* **brak historii:** usunięte albo przecenione ogłoszenie znika z `oferty.csv`, a poprzedni stan
  jest tylko w historii gita. Nie da się zapytać „jak zmieniały się ceny w Smerzynie?” ani
  „jak długo utrzymują się ogłoszenia w budżecie?”;
* **brak kontroli schematu:** błędną wartość (np. literówkę w `podstawa_zabudowy`) wykrywa dopiero
  strona albo skrypt, który na nią trafi;
* **brak zapytań:** każda analiza to nowy skrypt pandas zamiast jednego zapytania SQL;
* **duże dane nie mieszczą się w repo:** numeryczny model terenu 1 m (NMT GUGiK) dla całego
  obszaru i wszystkie działki ewidencyjne we wsiach z czołówki rankingu. Wyciągi Overture Maps
  i kafle Copernicus DEM już dziś leżą poza repo.

Git zostaje źródłem prawdy dla kodu, raportu i danych zbieranych ręcznie.

## Rozważone opcje

| Opcja | Do czego dobra | Ograniczenia | Koszt przy tej skali |
|---|---|---|---|
| Tylko git + CSV (stan obecny) | wersjonowanie, diffy, zero infrastruktury | brak historii ogłoszeń, kontroli schematu i zapytań | 0 zł |
| **CSV w repo + DuckDB** (etap 1) | SQL bezpośrednio na CSV, kontrola schematu w CI, historia jako plik append-only | dane publiczne jak całe repo; jeden piszący (agent) | 0 zł |
| **Cloudflare R2 + Parquet + DuckDB** (etap 2) | duże dane poza repo, zapytania SQL (także przestrzenne) bez serwera | DuckDB działa lokalnie i w CI, nie jest usługą dla strony | 0 zł do 10 GB-mies. (R2 Free), egress bez opłat |
| R2 + Basin Catalog (Apache Iceberg) | wersjonowane tabele na R2 | dodatkowa warstwa, dziś zbędna | 1 mln operacji katalogu i 10 GB kompakcji miesięcznie w cenie, plus zwykłe opłaty R2 |
| Cloudflare D1 (SQLite) + Worker (etap 3, opcjonalny) | API dla strony, zapisy z wielu miejsc, kopie Time Travel | limit 30 s na zapytanie, baza do 500 MB (Free), brak funkcji przestrzennych, token na całe konto (niżej) | 0 zł (Free: 5 GB łącznie, 5 mln odczytanych i 100 tys. zapisanych wierszy dziennie) |
| Postgres + PostGIS (np. Supabase, Neon) | najlepsze zapytania przestrzenne w SQL | kolejny dostawca i konto; cennika nie sprawdzono u źródła | do sprawdzenia |
| MotherDuck (hostowany DuckDB) | DuckDB w chmurze | kolejny dostawca; cennika nie sprawdzono u źródła | do sprawdzenia |

Limity i ceny Cloudflare sprawdzone 17.12.2026 w oficjalnej dokumentacji (źródła na końcu).
Od 1.01.2027 R2 Standard kosztuje 0,0185 USD za GB-miesiąc ponad darmowe 10 GB (wcześniej 0,015 USD).

## Rekomendacja: trzy etapy, każdy dopiero wtedy, gdy jest potrzebny

```
 etap 1 (teraz)        repo: dane/oferty.csv (stan bieżący, czyta go strona)
                             dane/obserwacje.csv (historia, tylko dopisywanie)
                             ceny, plany, ranking ... (jak dziś)
                                   │
                                   ▼
                       DuckDB lokalnie i w CI: widoki, kontrola schematu, zapytania

 etap 2 (duże dane)    R2 (bucket prywatny): NMT 1 m, działki ewidencyjne, Overture, DEM (Parquet)
                                   │
                                   ▼
                       DuckDB + spatial ─► wskaźniki, ranking ─► małe wyniki do repo (CSV)

 etap 3 (opcjonalny)   D1 + Worker: API dla strony albo zapisy spoza repo
```

### Etap 1: historia ogłoszeń bez serwera

`dane/oferty.csv` zostaje bez zmian: to bieżący stan, który czyta strona. Obok powstaje
`dane/obserwacje.csv`, do którego codzienna aktualizacja **tylko dopisuje** wiersze: jeden wiersz
na każde sprawdzenie ogłoszenia, także wtedy, gdy nic się nie zmieniło albo ogłoszenie zniknęło.

| Kolumna | Znaczenie |
|---|---|
| `sprawdzono` | data sprawdzenia (RRRR-MM-DD) |
| `url` | adres ogłoszenia; łączy obserwację z wierszem `oferty.csv` (także po jego usunięciu) |
| `status` | `aktywne`, `wstrzymane` (Adresowo), `usunięte` (Adresowo: „Ogłoszenie usunięte”), `archiwum` (Domiporta) albo `niedostępne` (błąd strony, nie da się ustalić) |
| `cena_zl`, `powierzchnia_m2` | wartości z ogłoszenia w dniu sprawdzenia (puste, gdy nieaktywne) |
| `uwagi` | np. „obniżka z 129 000 zł”, „ta sama działka co na Domiporcie” |

Usunięcie wiersza z `oferty.csv` (zgodnie z `CLAUDE.md`) nie usuwa historii: zostaje ostatnia
obserwacja ze statusem innym niż `aktywne`. Pierwsze wiersze można odtworzyć z historii gita
(każda wersja `oferty.csv` to obserwacje z dnia `sprawdzono`).

DuckDB czyta CSV bezpośrednio, bez importu. Skrypt `skrypty/05_baza.py` (do napisania) albo plik
`baza/widoki.sql` definiuje widoki i kontrole, a job `data` w CI uruchamia je razem z `03_ocena.py`.
Przykłady zapytań, które dziś wymagają osobnych skryptów:

```sql
-- jak długo ogłoszenia w budżecie pozostają aktywne
SELECT url, min(sprawdzono) AS pierwsze, max(sprawdzono) FILTER (WHERE status = 'aktywne') AS ostatnie
FROM read_csv('dane/obserwacje.csv') GROUP BY url;

-- zmiany cen
SELECT url, sprawdzono, cena_zl, cena_zl - lag(cena_zl) OVER (PARTITION BY url ORDER BY sprawdzono) AS zmiana
FROM read_csv('dane/obserwacje.csv') WHERE status = 'aktywne';
```

### Etap 2: R2 + Parquet + DuckDB dla dużych danych

Gdy zaczniemy liczyć na danych, które nie mieszczą się w repo:

* **NMT GUGiK 1 m** dla wsi z czołówki: spadki, skarpy, zagłębienia bezodpływowe, wysokość względem
  najbliższej wody (dziś `04_dzialka.py` sprawdza tylko narożniki i środek pojedynczej działki);
* **wszystkie działki ewidencyjne** we wsiach z czołówki: granice, powierzchnie, kształt, odległości
  od hałasu i wody; pozwoli znaleźć działki 800–1500 m² także bez ogłoszeń;
* wyciągi Overture Maps i kafle Copernicus DEM, dziś trzymane lokalnie.

Dane surowe i pośrednie leżą w **prywatnym buckecie R2** jako Parquet (rastry jako GeoTIFF).
DuckDB z rozszerzeniami `httpfs` (sekret typu `r2`) i `spatial` liczy na nich zapytania SQL,
a do repo trafiają tylko małe wyniki (CSV z wskaźnikami, jak dziś `metryki_miejscowosci.csv`).
Rozmiar NMT i działek dla wybranych wsi trzeba zmierzyć przy pierwszym pobraniu; darmowe 10 GB-mies.
R2 to granica, przy której warto przejrzeć retencję.

Basin Catalog (dawniej R2 Data Catalog, Apache Iceberg) dopiero wtedy, gdy będzie potrzebne
wersjonowanie tabel analitycznych.

### Etap 3: D1 tylko wtedy, gdy będzie potrzebne

D1 ma sens, gdy pojawi się jedna z potrzeb: strona ma czytać dane przez API zamiast z plików
przy buildzie, ogłoszenia mają zapisywać różne źródła poza repo albo część danych nie może być
publiczna. Do tego czasu D1 nic nie dodaje do etapów 1–2.

Ważne przy wdrożeniu: **token API z uprawnieniem D1 obejmuje wszystkie bazy D1 na koncie**.
Żeby agent nie miał dostępu do innych baz, można:

* założyć osobne konto Cloudflare tylko dla tego projektu, albo
* nie dawać agentowi tokenu D1 wcale: zapisuje przez Workera, który ma powiązanie (binding)
  tylko z tą jedną bazą i własny sekret do uwierzytelniania żądań.

## Szkic schematu (widoki DuckDB, później ewentualnie D1)

Typy i wartości odpowiadają obecnym plikom (`dane/README.md`). W etapie 1 to widoki na CSV
i kontrole w CI. W D1 te same definicje byłyby tabelami.

```sql
CREATE TYPE podstawa AS ENUM ('MPZP', 'WZ', 'pozwolenie na budowę', 'brak', 'brak informacji');
CREATE TYPE sprzedajacy AS ENUM ('biuro', 'właściciel', 'nie ustalono');
CREATE TYPE status_ogl AS ENUM ('aktywne', 'wstrzymane', 'usunięte', 'archiwum', 'niedostępne');

-- bieżące ogłoszenia (dane/oferty.csv); klucz: url
CREATE TABLE ogloszenia (
  url TEXT PRIMARY KEY,
  sprawdzono DATE NOT NULL,
  gmina TEXT NOT NULL,
  miejscowosc TEXT NOT NULL,
  powierzchnia_m2 DOUBLE NOT NULL CHECK (powierzchnia_m2 > 0),   -- zakres 800–1500 w widoku
  cena_zl INTEGER NOT NULL CHECK (cena_zl > 0),
  podstawa_zabudowy podstawa NOT NULL,
  media TEXT,
  sprzedajacy sprzedajacy NOT NULL,
  biuro TEXT,
  biuro_profil TEXT,                  -- link do profilu biura
  portal TEXT NOT NULL,
  uwagi TEXT,
  zrodlo TEXT NOT NULL CHECK (zrodlo IN ('portal', 'wyszukiwarka')),
  identyfikator_dzialki TEXT          -- pełny identyfikator EGiB, np. 041904_5.0016.409/34; opcjonalny
);

-- historia (dane/obserwacje.csv); tylko dopisywanie
CREATE TABLE obserwacje (
  url TEXT NOT NULL,                  -- bez klucza obcego: ogłoszenie mogło już zniknąć z oferty.csv
  sprawdzono DATE NOT NULL,
  status status_ogl NOT NULL,
  cena_zl INTEGER,
  powierzchnia_m2 DOUBLE,
  uwagi TEXT,
  PRIMARY KEY (url, sprawdzono)
);

CREATE TABLE ceny_miejscowosci (      -- dane/ceny_miejscowosci.csv
  miejscowosc TEXT NOT NULL,
  gmina TEXT NOT NULL,
  cena_typowa DOUBLE NOT NULL,        -- zł/m²
  zrodla TEXT NOT NULL,
  PRIMARY KEY (gmina, miejscowosc)
);

CREATE TABLE ceny_gminy (             -- dane/ceny_gminy.csv
  gmina TEXT PRIMARY KEY,
  cena_min DOUBLE, cena_max DOUBLE, cena_typowa DOUBLE,
  transakcyjna_rcn TEXT,              -- bywa zakresem, np. „170-201”
  ofertowa DOUBLE,
  zrodla TEXT NOT NULL,
  uwagi TEXT
);

CREATE TABLE plany_ogolne (           -- dane/plany_ogolne.csv
  gmina TEXT PRIMARY KEY,
  status_planu_ogolnego TEXT NOT NULL,
  uchwala TEXT,
  data TEXT,                          -- dziś tekst, np. „26.08.2026 (w mocy od 12.09.2026)”
  zrodla TEXT
);

CREATE TABLE dzialki (                -- dane/dzialki.csv (04_dzialka.py), kolumny jak w pliku
  identyfikator TEXT PRIMARY KEY,     -- TERYT gminy + obręb + numer; sam numer nie jest unikalny
  dzialka TEXT NOT NULL,              -- numer, np. 409/34
  obreb TEXT NOT NULL,
  gmina TEXT NOT NULL
  -- … pozostałe kolumny bez zmian
);

-- ogłoszenia w zakresie powierzchni z CLAUDE.md; progi docelowo w dane/parametry.json
CREATE VIEW oferty_w_zakresie AS
SELECT *, cena_zl / powierzchnia_m2 AS cena_zl_m2
FROM ogloszenia
WHERE powierzchnia_m2 BETWEEN 800 AND 1500;
```

Uwagi:

* Ranking, metryki i GeoJSON nadal generują skrypty (`02_analiza.py`, `03_ocena.py`); ich historia
  jest w gicie i nie trzeba jej dublować w bazie.
* `ceny_miejscowosci.csv` nie ma dziś daty. Jeśli ceny mają mieć historię, trzeba dodać kolumnę
  `sprawdzono` i dopisywać wiersze zamiast je nadpisywać (zmiana dla `03_ocena.py`: brać najnowszy).
* Deduplikacja między portalami: najpierw `identyfikator_dzialki`, gdy znany, potem
  powierzchnia + cena + miejscowość.
* Wyjątek „część większej działki” to zwykły wiersz z powierzchnią i ceną tej części oraz uwagą.

## Prywatność

Repozytorium jest **publiczne**, tak jak strona https://imrahil.github.io/land-finder/
(strona ma `noindex`, ale każdy z adresem ją otworzy). Budżet, faworyci, ogłoszenia, a po etapie 1
także cała historia obserwacji są więc publiczne.

* Na darmowym koncie GitHub zmiana repozytorium na prywatne **wyłącza GitHub Pages**: opublikowana
  strona zostaje automatycznie zdjęta. Pages z prywatnego repozytorium wymaga płatnego planu
  (Pro, Team, Enterprise), a strona i tak jest wtedy publiczna; dostęp ograniczony do zalogowanych
  daje tylko GitHub Enterprise Cloud.
* Jeśli prywatność ma znaczenie, realna opcja to osobny hosting strony z ograniczonym dostępem
  (np. Cloudflare Pages z Cloudflare Access) przy prywatnym repozytorium. To decyzja niezależna
  od bazy.
* Bucket R2 jest domyślnie prywatny, więc duże dane z etapu 2 nie są publiczne, dopóki ich
  świadomie nie udostępnimy. Wyniki zapisane w repo są publiczne.

## Niezawodność i bezpieczeństwo

* **Nic nie istnieje tylko w chmurze.** W etapie 1 wszystko jest w repo. W etapie 2 skrypt pobierania
  da się powtórzyć (dane źródłowe są publiczne: GUGiK, ULDK, Overture, Copernicus), a Parquet
  i GeoTIFF to formaty otwarte.
* **Tokeny:** R2 z uprawnieniem „Object Read & Write” ograniczonym do jednego bucketu. D1 patrz etap 3.
  Tokeny trzymane w sejfie poświadczeń środowiska, nigdy w repo ani w czacie (repo jest publiczne).
* **Kontrola danych w CI:** typy ENUM, klucze i unikalność `url`/`(url, sprawdzono)`; błąd zatrzymuje
  job `data` i jest zgłaszany w raporcie dziennym zamiast cicho psuć dane.
* D1 (jeśli kiedyś powstanie) ma Time Travel: 7 dni na planie Free, 30 dni na Workers Paid.
  To nie zastępuje eksportów do repo albo R2.

## Koszty

* Etap 1: **0 zł** (DuckDB jest darmowy, działa lokalnie i w GitHub Actions).
* Etap 2: **0 zł** do 10 GB-mies. w R2, 1 mln operacji klasy A i 10 mln klasy B miesięcznie;
  pobieranie danych (egress) bez opłat. Ponad limit: 0,0185 USD za GB-mies. od 1.01.2027.
* Etap 3: **0 zł** na planie Free (5 GB łącznie, baza do 500 MB, 10 baz, 5 mln odczytanych
  i 100 tys. zapisanych wierszy dziennie).

## Plan wdrożenia

1. **Etap 1.** `dane/obserwacje.csv` z opisem w `dane/README.md`, odtworzenie historii z gita,
   widoki i kontrole DuckDB (`baza/widoki.sql` albo `skrypty/05_baza.py`), krok w jobie `data` w CI,
   zasada w `CLAUDE.md`: codzienna aktualizacja dopisuje obserwacje. Progi powierzchni
   do `dane/parametry.json`, żeby widok, strona i raport miały jedno źródło.
2. **Etap 2**, gdy zaczniemy pracę z NMT 1 m albo działkami ewidencyjnymi: bucket R2, token na jeden
   bucket, skrypt pobierania do Parquet/GeoTIFF, wskaźniki w DuckDB + spatial; porównanie z obecnymi
   wynikami `02_analiza.py` i `04_dzialka.py` przed zamianą.
3. **Etap 3** tylko przy jednej z potrzeb opisanych wyżej, z osobnym kontem albo zapisem przez Workera.

Każdy etap jest odwracalny: dane zostają w otwartych formatach (CSV, Parquet, GeoTIFF), a repo
zawiera wszystko, co potrzebne do odtworzenia wyników.

## Otwarte decyzje

* Czy historia obserwacji może być publiczna (repo i strona są publiczne)?
* Czy strona ma pokazywać historię ogłoszeń (np. obniżki cen)?
* Które wsie wchodzą do etapu 2 (np. faworyci i pierwsza dziesiątka w budżecie)?
* Jak długo trzymać surowe dane na R2?

## Źródła (sprawdzone 17.12.2026)

Treść dokumentacji Cloudflare, GitHuba i DuckDB przeczytana w ich oficjalnych repozytoriach
dokumentacji na GitHubie (cloudflare/cloudflare-docs, github/docs, duckdb/duckdb-web); poniżej adresy
opublikowanych stron.

* Widoczność repozytorium: API GitHuba (`GET /repos/imrahil/land-finder`: `"visibility": "public"`).
* GitHub Pages — dostępność w planach: <https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages>
* GitHub — skutki zmiany repozytorium na prywatne (Pages zdjęte na planie Free): <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility>
* GitHub Pages — strony prywatne tylko w Enterprise Cloud: <https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site>
* Cloudflare D1 — cennik: <https://developers.cloudflare.com/d1/platform/pricing/>
* Cloudflare D1 — limity: <https://developers.cloudflare.com/d1/platform/limits/>
* Cloudflare D1 — Time Travel: <https://developers.cloudflare.com/d1/reference/time-travel/>
* Cloudflare — uprawnienia tokenów API (D1 Read/Edit jako uprawnienia konta): <https://developers.cloudflare.com/fundamentals/api/reference/permissions/>
* Cloudflare R2 — tokeny ograniczone do bucketów: <https://developers.cloudflare.com/r2/api/tokens/>
* Cloudflare R2 — cennik i plan darmowy: <https://developers.cloudflare.com/r2/pricing/>
* Cloudflare Basin Catalog (dawniej R2 Data Catalog): <https://developers.cloudflare.com/basin-catalog/>,
  cennik: <https://developers.cloudflare.com/basin-catalog/platform/pricing/>
* DuckDB — Cloudflare R2: <https://duckdb.org/docs/stable/guides/network_cloud_storage/cloudflare_r2_import>
* DuckDB — rozszerzenie spatial: <https://duckdb.org/docs/stable/core_extensions/spatial/overview>

# Baza danych i przetwarzanie danych — projekt

Status: **propozycja** (17.12.2026). Nic z tego dokumentu nie jest jeszcze wdrożone;
obecny system (CSV/GeoJSON w repozytorium, skrypty Pythona, strona statyczna) działa dalej.

## Po co zmiana

Dane wyselekcjonowane w `dane/` są małe (ok. 300 KB, 122 miejscowości, kilkadziesiąt ogłoszeń),
więc problemem nie jest skala, tylko niezawodność i historia:

* brak wymuszania schematu — uszkodzony wiersz CSV wykrywa dopiero skrypt, który na niego trafi;
* brak historii — usunięte albo przecenione ogłoszenie znika z pliku, a poprzedni stan żyje
  tylko w historii gita; nie da się zapytać „jak zmieniała się cena działek w Smerzynie?”
  ani „jak długo utrzymują się ogłoszenia w budżecie?”;
* brak zapytań — każda analiza to nowy skrypt pandas zamiast jednego zapytania SQL;
* dane naprawdę duże (wyciągi Overture Maps, kafle DEM Copernicus) i tak żyją poza repo
  jako Parquet i są przetwarzane skryptami `skrypty/01_*.py` i `02_*.py`.

Git zostaje źródłem prawdy dla kodu, raportu i danych wejściowych zbieranych ręcznie.
Baza ma dodać: schemat, historię obserwacji, zapytania i wygodne serwowanie stronie www.

## Rozważone opcje

| Opcja | Do czego dobra | Ograniczenia | Koszt przy tej skali |
|---|---|---|---|
| Tylko git + CSV (stan obecny) | wersjonowanie, diffy, zero infrastruktury | brak schematu, historii i zapytań | 0 zł |
| SQLite lokalnie + DuckDB | schemat, SQL, analityka na Parquet, zero usług | brak dostępu sieciowego dla strony; jeden piszący | 0 zł |
| Cloudflare D1 (SQLite) + Workers | serwowanie stronie, zapisy z codziennej aktualizacji, kopie Time Travel | OLTP: jedna baza przetwarza zapytania szeregowo, limit 30 s na zapytanie, brak funkcji przestrzennych; nie do „crunchingu” | 0 zł (plan Free: 5 GB, 5 mln odczytów i 100 tys. zapisów dziennie, baza do 500 MB) |
| Cloudflare R2 + Parquet + DuckDB | surowe dane przestrzenne, archiwa, analityka SQL (w tym rozszerzenie spatial) bez serwera | DuckDB działa lokalnie/w CI, nie jako usługa dla strony | 0 zł (R2 Free: 10 GB-mies., brak opłat za egress) |
| R2 + Basin Catalog (Apache Iceberg) | wersjonowane tabele na R2, time travel, DuckDB/Spark/Trino | dodatkowa warstwa; dziś przerost formy | 0 zł do 1 mln operacji katalogu miesięcznie |
| Postgres + PostGIS (Supabase/Neon) | najlepsze zapytania przestrzenne w SQL | kolejny dostawca; Supabase Free usypia projekt po tygodniu bezczynności, Pro od 25 USD/mies. | 0–25 USD/mies. |
| MotherDuck (hostowany DuckDB) | analityka w chmurze bez własnej maszyny | plan Business 250 USD/mies.; darmowy Lite ma limity obliczeń | 0 zł (Lite) |

Ceny i limity sprawdzone 17.12.2026; źródła na końcu dokumentu. Przed wdrożeniem zweryfikować
ponownie — plany darmowe zmieniają się często.

## Rekomendowana architektura: trzy warstwy

```
                 ┌─────────────────────────────────────────────┐
  codzienna      │  Cloudflare D1 (SQLite)                     │
  aktualizacja ─►│  ogłoszenia, obserwacje (historia), ceny,   │─► Worker/API ─► strona www
  (agent)        │  miejscowości, ranking, plany ogólne        │
                 └──────────────┬──────────────────────────────┘
                                │ eksport snapshotu (SQL/CSV)
                                ▼
                 ┌─────────────────────────────────────────────┐
                 │  repozytorium git (źródło prawdy: kod,      │
                 │  RAPORT.md, dane wejściowe, snapshoty)      │
                 └─────────────────────────────────────────────┘

  Overture/DEM ─► Cloudflare R2 (Parquet, surowe i archiwalne)
                                │
                                ▼
                 DuckDB + spatial (lokalnie / w CI) ─► metryki, ranking ─► D1 i repo
```

1. **Warstwa operacyjna — D1.** Tabele ogłoszeń, miejscowości, cen, planów ogólnych i rankingu.
   Strona www czyta przez Workera (albo dalej statycznie, z eksportu przy buildzie — decyzja
   przy wdrożeniu). D1 nie służy do ciężkiej analityki ani zapytań przestrzennych.
2. **Historia — obserwacje append-only.** Każde codzienne sprawdzenie dopisuje wiersz obserwacji
   zamiast nadpisywać ogłoszenie. Usunięcia, zmiany cen i czas życia ogłoszeń stają się zapytaniami.
3. **Warstwa analityczna — R2 + Parquet + DuckDB.** Surowe wyciągi przestrzenne i archiwa
   lądują na R2 (brak opłat za egress ułatwia pobieranie do analizy). DuckDB z rozszerzeniem
   spatial liczy metryki zapytaniami SQL bezpośrednio na Parquet z R2. Basin Catalog (Iceberg)
   dopiero, gdyby potrzebne było wersjonowanie tabel analitycznych.

## Szkic schematu (D1 / SQLite)

```sql
CREATE TABLE miejscowosci (
  id INTEGER PRIMARY KEY,
  gmina TEXT NOT NULL,
  nazwa TEXT NOT NULL,
  lat REAL, lon REAL,
  UNIQUE (gmina, nazwa)
);

CREATE TABLE ogloszenia (
  id INTEGER PRIMARY KEY,
  miejscowosc_id INTEGER REFERENCES miejscowosci(id),
  portal TEXT NOT NULL,               -- adresowo.pl, domiporta.pl, strona biura, otodom.pl
  url TEXT NOT NULL UNIQUE,
  powierzchnia_m2 REAL NOT NULL CHECK (powierzchnia_m2 BETWEEN 800 AND 1500),
  podstawa_zabudowy TEXT,             -- MPZP / WZ / pozwolenie / brak informacji
  media TEXT,
  sprzedajacy TEXT,                   -- właściciel / biuro
  biuro TEXT,
  numer_dzialki TEXT,                 -- do deduplikacji między portalami, np. 409/34
  zrodlo TEXT,                        -- jak zweryfikowano (portal / strona biura)
  uwagi TEXT,
  dodano TEXT NOT NULL                -- data ISO
);

-- historia: jeden wiersz na każde sprawdzenie, nigdy nie nadpisujemy
CREATE TABLE obserwacje (
  id INTEGER PRIMARY KEY,
  ogloszenie_id INTEGER NOT NULL REFERENCES ogloszenia(id),
  sprawdzono TEXT NOT NULL,           -- data ISO
  status TEXT NOT NULL CHECK (status IN ('aktywne','usuniete','archiwum','niezweryfikowane')),
  cena_zl INTEGER,
  UNIQUE (ogloszenie_id, sprawdzono)
);

CREATE TABLE ceny_miejscowosci (
  miejscowosc_id INTEGER REFERENCES miejscowosci(id),
  data TEXT NOT NULL,
  cena_zl_m2 REAL NOT NULL,
  zrodlo TEXT,
  PRIMARY KEY (miejscowosc_id, data)
);

CREATE TABLE plany_ogolne (
  gmina TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  data TEXT NOT NULL,
  zrodlo TEXT
);

CREATE TABLE metryki (                -- snapshot z 02_analiza.py / DuckDB
  miejscowosc_id INTEGER REFERENCES miejscowosci(id),
  przebieg TEXT NOT NULL,             -- identyfikator/data przebiegu analizy
  wskaznik TEXT NOT NULL,
  wartosc REAL,
  PRIMARY KEY (miejscowosc_id, przebieg, wskaznik)
);

CREATE TABLE ranking (                -- wynik 03_ocena.py
  miejscowosc_id INTEGER REFERENCES miejscowosci(id),
  przebieg TEXT NOT NULL,
  miejsce INTEGER,
  ocena REAL,
  budzet TEXT,                        -- mieści się / na granicy / ponad budżet
  PRIMARY KEY (miejscowosc_id, przebieg)
);

CREATE TABLE dzialki (                -- konkretne działki ewidencyjne (04_dzialka.py)
  identyfikator TEXT PRIMARY KEY,     -- np. 041904_5.0016.409/34
  miejscowosc_id INTEGER REFERENCES miejscowosci(id),
  powierzchnia_m2 REAL,
  wysokosc_m REAL,
  mpzp TEXT,
  powodz TEXT,
  sprawdzono TEXT
);

CREATE TABLE przebiegi (              -- audyt codziennych aktualizacji i analiz
  id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  rodzaj TEXT NOT NULL,               -- aktualizacja ofert / analiza / ocena
  opis TEXT,
  commit_sha TEXT
);
```

Uwagi do schematu:

* `CHECK (powierzchnia_m2 BETWEEN 800 AND 1500)` wymusza zasadę powierzchni z `CLAUDE.md`
  na poziomie bazy; wyjątek (część większej działki) zapisujemy jako osobne ogłoszenie
  z powierzchnią tej części i uwagą.
* Deduplikacja między portalami: najpierw `numer_dzialki` + miejscowość, potem
  powierzchnia + cena + lokalizacja; różnice cen między portalami trafiają do `obserwacje`
  jako osobne ogłoszenia powiązane uwagą, nie jako „nowe znaleziska”.
* Widok „aktualne ogłoszenia” = ostatnia obserwacja o statusie `aktywne` dla każdego ogłoszenia;
  z niego generuje się `dane/oferty.csv` dla strony i raportu, dopóki strona czyta pliki.

## Przepływy

**Codzienna aktualizacja.** Agent sprawdza ogłoszenia jak dziś, ale wynik zapisuje jako
obserwacje w D1 (nowe ogłoszenia po weryfikacji na portalu/stronie biura, zgodnie z zasadami
w `CLAUDE.md`), potem eksportuje snapshot do repo (`dane/oferty.csv` generowane z widoku)
i commituje zmiany materialne. Raport dzienny bez zmian.

**Analiza przestrzenna.** `01_pobierz_overture.py` zapisuje Parquet na R2 zamiast na dysk
tymczasowy; metryki liczy DuckDB (SQL + spatial) albo obecny `02_analiza.py`, wynik ląduje
w `metryki` jako nowy przebieg, a `03_ocena.py` zapisuje `ranking`. Poprzednie przebiegi
zostają — zmiany rankingu w czasie są zapytaniem, nie zgadywaniem.

**Strona www.** Etap 1: bez zmian (pliki z repo przy buildzie). Etap 2 (opcjonalnie):
Worker z D1 jako API, strona na Cloudflare Pages; wtedy budżet i faworyci przestają być
publiczne tylko o tyle, o ile API tego nie wystawia — patrz „Prywatność”.

## Niezawodność, kopie, bezpieczeństwo

* **Nic nie istnieje tylko w Cloudflare.** Po każdej aktualizacji eksport D1 (SQL dump)
  trafia do repo albo na R2; Parquet na R2 jest formatem otwartym, czytanym bez Cloudflare.
* D1 ma Time Travel (odtwarzanie do punktu w czasie) — przydatne przy błędnej migracji,
  ale nie zastępuje eksportów.
* Token API Cloudflare tylko z zakresem na tę bazę i bucket; przechowywany w sejfie
  poświadczeń agenta, nigdy w repo ani w czacie. Codzienny przebieg potrzebuje zapisu
  do D1 i R2 oraz odczytu eksportów.
* Migracje schematu jako pliki SQL w repo (`baza/migracje/`), stosowane narzędziem
  `wrangler d1 migrations`; każda migracja ma odwrotność albo eksport sprzed zastosowania.
* Walidacja przy zapisie: ograniczenia `CHECK`, klucze obce, unikalność URL i obserwacji;
  odrzucony zapis zgłasza się w raporcie dziennym zamiast cicho psuć dane.

## Prywatność

Repozytorium jest prywatne, ale opublikowana strona GitHub Pages jest publiczna dla każdego,
kto zna adres (budżet i faworyci są na niej widoczne, strona ma `noindex`). Przeniesienie
strony na Cloudflare Pages z dostępem ograniczonym (np. Cloudflare Access) rozwiązałoby to
przy okazji; samo D1/R2 prywatności strony nie zmienia. Decyzja osobna od bazy.

## Koszty

Przy obecnej skali: **0 zł miesięcznie** (plany darmowe D1 i R2 z zapasem rzędów wielkości).
Pierwszy płatny krok to Workers Paid 5 USD/mies., gdyby limity dzienne zaczęły przeszkadzać.
Dla porównania Supabase Pro to 25 USD/mies., a MotherDuck Business 250 USD/mies. — dlatego
rekomendacja trzyma się Cloudflare + lokalnego DuckDB.

## Plan wdrożenia etapami

1. **SQLite lokalnie (bez usług).** Schemat jak wyżej w pliku `baza/land-finder.sqlite`
   (albo generowany z CSV skryptem), import obecnych CSV, widok aktualnych ogłoszeń,
   testy spójności w CI. Zero kont i tokenów; od razu daje historię i zapytania.
2. **DuckDB nad Parquet.** Przepisać najcięższe fragmenty `02_analiza.py` na zapytania
   DuckDB + spatial; porównać wyniki z obecnymi metrykami.
3. **Cloudflare D1 + R2.** Konto, baza D1, bucket R2, token o wąskim zakresie;
   codzienna aktualizacja pisze obserwacje do D1 i eksportuje snapshot do repo;
   surowe Parquet na R2.
4. **Opcjonalnie:** strona na Cloudflare Pages + Worker/API z D1, dostęp przez Access;
   Basin Catalog/Iceberg, gdyby analityka urosła do wersjonowanych tabel.

Każdy etap jest odwracalny: dane zostają w otwartych formatach (CSV, SQL dump, Parquet),
a repo nadal zawiera wszystko potrzebne do odtworzenia wyników.

## Otwarte decyzje

* Czy strona ma czytać z D1 przez API, czy zostać statyczna z eksportami przy buildzie?
* Czy ograniczać dostęp do strony (Cloudflare Access), skoro budżet i faworyci są dziś publiczne?
* Jak długo trzymać surowe archiwa na R2 (retencja snapshotów Overture/DEM)?
* Czy metryki w formie długiej (`metryki` wyżej), czy szerokiej jak obecny
  `metryki_miejscowosci.csv` — długa jest elastyczniejsza, szeroka wygodniejsza w pandas.

## Źródła (sprawdzone 17.12.2026)

* Cloudflare R2 — cennik i plan darmowy: <https://developers.cloudflare.com/r2/pricing/>
* Cloudflare D1 — limity i cennik (zestawienie): <https://leanopstech.com/blog/cloudflare-d1-pricing/>
* Cloudflare Basin Catalog (Iceberg na R2): <https://cloudparts.dev/technologies/basin-catalog/>
* DuckDB i MotherDuck — ceny: <https://panoply.io/tools/duckdb/>
* Supabase — limity planu darmowego i Pro: <https://askgpu.com/supabase-pricing/>

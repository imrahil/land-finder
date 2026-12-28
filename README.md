# land-finder

Gdzie kupić działkę budowlaną w okolicach Bydgoszczy? Analiza ceny, hałasu (drogi, kolej, lotnisko),
ryzyka powodzi i osuwisk, dojazdu do centrum i na lotnisko oraz „rzeczy, o których łatwo nie wiedzieć”
(plan ogólny gminy i warunki zabudowy, linie wysokiego napięcia, nowe drogi, fermy, skażenie po Zachemie,
woda). Budżet: ok. 100 zł/m², działki ok. 800–1500 m². Stan na grudzień 2026.

**➡ Pełny raport: [RAPORT.md](RAPORT.md)**

**➡ Strona www: https://imrahil.github.io/land-finder/** (mapa, ranking z filtrem budżetu i raport;
działa po jednorazowym włączeniu GitHub Pages, zob. [Strona www](#strona-www))

## Najważniejsze wnioski

* **W budżecie ok. 100 zł/m²** najlepiej wypadają Dziemionna, Dobromierz i Januszkowo w gminie
  Nowa Wieś Wielka, na południowy wschód od miasta: ok. 95–100 zł/m², 26–27 min do centrum, 18 min
  na lotnisko, poza korytarzem lotniska i z dala od rzek, plan ogólny gminy już uchwalony. Unikaj
  działek przy DK25 i torach. Taniej i ciszej, ale dalej od miasta: Dąbrowa Wielka i Leszyce
  (ok. 65–90 zł/m², 33–34 min).
* **Olimpin**, najlepsza miejscowość rankingu ogólnego (20 min do centrum, 12 min na lotnisko), jest
  na granicy budżetu: typowo ok. 130 zł/m², oferty od ok. 87 zł/m².
* **Smerzyn mieści się w budżecie** (ok. 105 zł/m², 8. miejsce z 30 miejscowości w budżecie): cisza,
  las i jezioro, ale 36 min do centrum poza szczytem. Twoje ulubione działki w Smerzynie (biuro TARA,
  409/34 za 100 000 zł i 409/35 obok za 98 000 zł) mieszczą się w budżecie i mają pozwolenie na budowę
  z projektem domu. Wodociąg i prąd dochodzą do ich granicy, ale ok. 50 m dalej jest mokradło ze stawem:
  przed zakupem zbadaj wodę gruntową. **Strzelce Górne** (ok. 175 zł/m²) przekraczają
  budżet o ok. 75 %. Mają lepszy dojazd (28 min) i usługi na miejscu.
* **Aktualne oferty** (28.12.2026), np. działka 958 m² z MPZP, kanalizacją i wodociągiem w Dziemionnie
  za 91 tys. zł od właściciela (95 zł/m²), działki z WZ we Władysławowie (74–80 zł/m²), tańsza
  działka z WZ w Oporówku (65 tys. zł, 63 zł/m²), działka 1064 m² z MPZP w Gorzeniu (115 tys. zł,
  108 zł/m²), a od 18.12. dwie działki z MPZP w Czarżach (72 i 95 zł/m²) i działka 995 m² z WZ
  w Stronnie, gmina Dobrcz (93 zł/m²); 20.12. doszły działka 808 m² w Łabiszynie-Wsi (90 zł/m², bez
  informacji o WZ) i 1000 m² we Władysławowie z WZ tylko na dom z płaskim dachem (79 zł/m²), a 2 ogłoszenia
  trafiły do archiwum; 21.12. doszły działka 993 m² z WZ w Stronnie (96 zł/m²) i 839 m² z WZ we
  Władysławowie od właściciela (120 zł/m², na granicy budżetu). 27.12. potwierdziłem 52 z 57 ogłoszeń
  (obie działki TARA w Smerzynie bez zmian cen), usunąłem 2 nieaktywne (Ojrzanowo 1200 m² i Władysławowo
  1000 m² biura Ojczenasz), działka 1000 m² w Czarżach potaniała do 85 tys. zł (85 zł/m²), a 1054 m²
  w Dziemionnie podrożała do 110 670 zł (105 zł/m²). Doszło 5 ofert: cztery w Stronnie (gmina Dobrcz,
  69–92 zł/m²; najtańsza 1273 m² ma tylko projekt decyzji WZ, pozostałe wydane WZ) i 894 m² z WZ
  w Czarżach (99 zł/m², od właściciela). 28.12. udało się sprawdzić na bieżąco tylko 8 ogłoszeń: bez zmian cen, żadne nie zniknęło. Na Otodom najtańsza działka w miejscowości Strzelce Górne (800–1500 m²) nadal kosztuje
  130 zł/m², ale bez weryfikacji poza Otodom jej nie dopisuję. 60 sprawdzonych ogłoszeń (tylko działki ok. 800–1500 m²) jest w [`dane/oferty.csv`](dane/oferty.csv),
  na stronie (sekcja „Oferty”)
  i w punkcie 6 raportu, razem z oceną biur i listą innych źródeł (portale, przetargi gmin i KOWR,
  licytacje). Otodom ma API tylko dla ogłoszeniodawców (wystawianie własnych ofert), więc cudzych
  ogłoszeń nie da się pobierać automatycznie.
* **Uwaga:** w gminach bez planu ogólnego (m.in. Dobrcz i Łabiszyn) od 1.09.2026 r. nie da się uzyskać
  nowych warunków zabudowy. Kupuj tam tylko działki w MPZP albo z ważną decyzją WZ. Do ceny działki
  dolicz podatek, notariusza i przyłącza (w tym szambo lub oczyszczalnię, jeśli nie ma kanalizacji).

## Zawartość

| Ścieżka | Opis |
|---|---|
| [`RAPORT.md`](RAPORT.md) | raport z rekomendacją, porównaniem faworytów, listą kontrolną i źródłami |
| [`CLAUDE.md`](CLAUDE.md) | Twoje wytyczne do kolejnych analiz: kryteria, budżet, faworyci, forma wyników |
| [`dane/`](dane/README.md) | ranking, wskaźniki dla 122 miejscowości, ceny, statusy planów ogólnych, mapy GeoJSON |
| [`dane/oferty.csv`](dane/oferty.csv) | wybrane ogłoszenia działek (cena, powierzchnia, podstawa zabudowy, biuro, link), z datą sprawdzenia |
| [`dane/dzialki.csv`](dane/dzialki.csv), [`ilustracje/`](ilustracje/) | sprawdzone konkretne działki (Geoportal, ISOK, OSM) i ich ortofotomapy |
| [`dane/miejscowosci.geojson`](dane/miejscowosci.geojson) | mapa ocen (GitHub wyświetla ją interaktywnie) |
| [`dane/warstwy.geojson`](dane/warstwy.geojson) | mapa: drogi ekspresowe, S10 w budowie, linie WN, wiatraki, korytarze lotniska |
| [`skrypty/`](skrypty/) | pobieranie danych (Overture Maps), analiza przestrzenna, ranking i sprawdzanie działek (Python) |
| [`strona/`](strona/README.md) | strona www raportu (React + Vite + Leaflet), publikowana na GitHub Pages |
| [`.github/workflows/`](.github/workflows/) | CI (lint, testy, build, aktualność danych) i publikacja strony z gałęzi `main` |

## Odtworzenie wyników

```bash
pip install geopandas pyarrow networkx rasterio scipy
python3 skrypty/01_pobierz_overture.py /tmp/ov          # dane Overture Maps (anonimowo z S3)
# kafle Copernicus DEM GLO-30 (N52/N53 × E017/E018) do /tmp/dem
python3 skrypty/02_analiza.py /tmp/ov /tmp/dem dane      # wskaźniki przestrzenne
python3 skrypty/03_ocena.py dane                         # ranking i mapa (tu zmienisz wagi i budżet)
python3 skrypty/04_dzialka.py dane ilustracje 041904_5.0016.409/34 041904_5.0016.409/35   # konkretne działki
```

## Strona www

Każdy push na `main` uruchamia [`deploy.yml`](.github/workflows/deploy.yml): najpierw testy z
[`ci.yml`](.github/workflows/ci.yml), potem build strony z `strona/`, do którego skrypt
[`strona/scripts/kopiuj-dane.mjs`](strona/scripts/kopiuj-dane.mjs) kopiuje `RAPORT.md` i pliki z `dane/`
z tego samego commita. Gotowa strona trafia na GitHub Pages. Zmiana cen czy raportu na `main` wystarczy,
żeby strona się zaktualizowała.

**Jednorazowo:** w ustawieniach repozytorium wybierz *Settings → Pages → Build and deployment → Source:
GitHub Actions*.

**Uwaga na prywatność:** to repozytorium jest prywatne. GitHub Pages z prywatnego repozytorium działa
tylko w płatnych planach (Pro, Team, Enterprise), a opublikowana strona jest i tak **publiczna** dla każdego,
kto zna adres (dostęp tylko dla wybranych osób daje wyłącznie GitHub Enterprise Cloud). Na stronie widać
Twój budżet i faworytów. Strona ma znacznik `noindex`, więc wyszukiwarki nie powinny jej pokazywać,
ale to nie jest zabezpieczenie.

Lokalnie (Node 22+):

```bash
cd strona
npm ci
npm run dev       # serwer deweloperski (najpierw kopiuje raport i dane)
npm run lint && npm test && npm run build
npm run e2e       # Playwright; raz wcześniej: npx playwright install chromium
```

Dane: © Overture Maps Foundation, w tym © współtwórcy OpenStreetMap (ODbL) i punkty adresowe PRG (GUGiK);
Copernicus DEM GLO-30 © DLR e.V. 2010–2014 i © Airbus Defence and Space GmbH 2014–2018
(program Copernicus UE i ESA). Ceny i statusy planów: źródła w [RAPORT.md](RAPORT.md#źródła).

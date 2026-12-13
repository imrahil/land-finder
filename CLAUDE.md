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

## Budżet

* Ok. **100 zł za m²** działki (stan na grudzień 2026).
* Przy każdej polecanej miejscowości podawaj cenę w zł/m² i to, czy mieści się w budżecie. Droższe
  miejsca pokazuj tylko z wyraźną informacją, o ile przekraczają budżet.
* W `skrypty/03_ocena.py` budżet to `BUDZET_ZL_M2`: typowa cena do 110 zł/m² „mieści się”,
  111–130 zł/m² jest „na granicy”, wyżej „ponad budżet”.

## Moi faworyci

* **Strzelce Górne**: gmina Dobrcz, powiat bydgoski, na północ od Bydgoszczy (ok. 14 km od centrum,
  na północ od Fordonu). Prawidłowa nazwa to „Strzelce Górne”. Zapisuj ją dokładnie tak, z polskimi
  znakami, także w zdaniach (np. „wieś Strzelce Górne”, „w miejscowości Strzelce Górne”). Nie myl jej
  z sąsiednią wsią Strzelce Dolne.
* **Smerzyn**: gmina Łabiszyn, powiat żniński, na południe od Bydgoszczy.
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
* `skrypty/02_analiza.py` liczy wskaźniki przestrzenne. Potrzebuje danych Overture Maps
  (`skrypty/01_pobierz_overture.py`) i kafli Copernicus DEM GLO-30 (komendy w `README.md`).
* Po zmianie danych, wag albo budżetu zaktualizuj tabele i wnioski w `RAPORT.md` i `README.md`.

# land-finder

Gdzie kupić działkę budowlaną w okolicach Bydgoszczy? Analiza ceny, hałasu (drogi, kolej, lotnisko),
ryzyka powodzi i osuwisk, dojazdu do centrum i na lotnisko oraz „rzeczy, o których łatwo nie wiedzieć”
(plan ogólny gminy i warunki zabudowy, linie wysokiego napięcia, nowe drogi, fermy, skażenie po Zachemie,
woda). Stan na grudzień 2026.

**➡ Pełny raport: [RAPORT.md](RAPORT.md)**

## Najważniejsze wnioski

* **Najlepszy kompromis:** gmina Nowa Wieś Wielka na południowy wschód od miasta (Olimpin, Prądocin,
  Januszkowo, Dobromierz, Dziemionna): ok. 100–150 zł/m², 20–27 min do centrum, 12–18 min na lotnisko,
  poza korytarzem lotniska i z dala od rzek, plan ogólny gminy już uchwalony. Unikaj działek przy DK25
  i torach.
* **Smerzyn** (13. miejsce na 111) wygrywa ze **Strzelcami Górnymi** (51.) ceną (ok. 105 vs 175 zł/m²),
  ciszą, lasem i jeziorem, ale przegrywa dojazdem (36 vs 28 min poza szczytem).
* **Uwaga:** w gminach bez planu ogólnego (m.in. Dobrcz i Łabiszyn) od 1.09.2026 r. nie da się uzyskać
  nowych warunków zabudowy. Kupuj tam tylko działki w MPZP albo z ważną decyzją WZ.

## Zawartość

| Ścieżka | Opis |
|---|---|
| [`RAPORT.md`](RAPORT.md) | raport z rekomendacją, porównaniem faworytów, listą kontrolną i źródłami |
| [`dane/`](dane/README.md) | ranking, wskaźniki dla 122 miejscowości, ceny, statusy planów ogólnych, mapy GeoJSON |
| [`dane/miejscowosci.geojson`](dane/miejscowosci.geojson) | mapa ocen (GitHub wyświetla ją interaktywnie) |
| [`dane/warstwy.geojson`](dane/warstwy.geojson) | mapa: drogi ekspresowe, S10 w budowie, linie WN, wiatraki, korytarze lotniska |
| [`skrypty/`](skrypty/) | pobieranie danych (Overture Maps), analiza przestrzenna i ranking (Python) |

## Odtworzenie wyników

```bash
pip install geopandas pyarrow networkx rasterio scipy
python3 skrypty/01_pobierz_overture.py /tmp/ov          # dane Overture Maps (anonimowo z S3)
# kafle Copernicus DEM GLO-30 (N52/N53 × E017/E018) do /tmp/dem
python3 skrypty/02_analiza.py /tmp/ov /tmp/dem dane      # wskaźniki przestrzenne
python3 skrypty/03_ocena.py dane                         # ranking i mapa (tu zmienisz wagi)
```

Dane: © Overture Maps Foundation, w tym © współtwórcy OpenStreetMap (ODbL) i punkty adresowe PRG (GUGiK);
Copernicus DEM GLO-30 © DLR e.V. 2010–2014 i © Airbus Defence and Space GmbH 2014–2018
(program Copernicus UE i ESA). Ceny i statusy planów: źródła w [RAPORT.md](RAPORT.md#źródła).

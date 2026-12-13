# land-finder

Gdzie kupić działkę budowlaną w okolicach Bydgoszczy? Analiza ceny, hałasu (drogi, kolej, lotnisko),
ryzyka powodzi i osuwisk, dojazdu do centrum i na lotnisko oraz „rzeczy, o których łatwo nie wiedzieć”
(plan ogólny gminy i warunki zabudowy, linie wysokiego napięcia, nowe drogi, fermy, skażenie po Zachemie,
woda). Budżet: ok. 100 zł/m². Stan na grudzień 2026.

**➡ Pełny raport: [RAPORT.md](RAPORT.md)**

## Najważniejsze wnioski

* **W budżecie ok. 100 zł/m²** najlepiej wypadają Dziemionna, Dobromierz i Januszkowo w gminie
  Nowa Wieś Wielka, na południowy wschód od miasta: ok. 95–100 zł/m², 26–27 min do centrum, 18 min
  na lotnisko, poza korytarzem lotniska i z dala od rzek, plan ogólny gminy już uchwalony. Unikaj
  działek przy DK25 i torach. Taniej i ciszej, ale dalej od miasta: Dąbrowa Wielka i Leszyce
  (ok. 65–90 zł/m², 33–34 min).
* **Olimpin**, najlepsza miejscowość rankingu ogólnego (20 min do centrum, 12 min na lotnisko), jest
  na granicy budżetu: typowo ok. 130 zł/m², oferty od ok. 87 zł/m².
* **Smerzyn mieści się w budżecie** (ok. 105 zł/m², 8. miejsce z 30 miejscowości w budżecie): cisza,
  las i jezioro, ale 36 min do centrum poza szczytem. **Strzelce Górne** (ok. 175 zł/m²) przekraczają
  budżet o ok. 75 %. Mają lepszy dojazd (28 min) i usługi na miejscu.
* **Uwaga:** w gminach bez planu ogólnego (m.in. Dobrcz i Łabiszyn) od 1.09.2026 r. nie da się uzyskać
  nowych warunków zabudowy. Kupuj tam tylko działki w MPZP albo z ważną decyzją WZ. Do ceny działki
  dolicz podatek, notariusza i przyłącza (w tym szambo lub oczyszczalnię, jeśli nie ma kanalizacji).

## Zawartość

| Ścieżka | Opis |
|---|---|
| [`RAPORT.md`](RAPORT.md) | raport z rekomendacją, porównaniem faworytów, listą kontrolną i źródłami |
| [`CLAUDE.md`](CLAUDE.md) | Twoje wytyczne do kolejnych analiz: kryteria, budżet, faworyci, forma wyników |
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
python3 skrypty/03_ocena.py dane                         # ranking i mapa (tu zmienisz wagi i budżet)
```

Dane: © Overture Maps Foundation, w tym © współtwórcy OpenStreetMap (ODbL) i punkty adresowe PRG (GUGiK);
Copernicus DEM GLO-30 © DLR e.V. 2010–2014 i © Airbus Defence and Space GmbH 2014–2018
(program Copernicus UE i ESA). Ceny i statusy planów: źródła w [RAPORT.md](RAPORT.md#źródła).

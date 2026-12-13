# Dane

Stan na grudzień 2026. Opis metody i wnioski są w [`../RAPORT.md`](../RAPORT.md).

| Plik | Co zawiera | Skąd |
|---|---|---|
| [`ranking.csv`](ranking.csv) | Oceny 0–100 i miejsce w rankingu każdej miejscowości, plus warianty wag | `skrypty/03_ocena.py` |
| [`metryki_miejscowosci.csv`](metryki_miejscowosci.csv) | Surowe wskaźniki przestrzenne (dojazd, hałas, woda, uciążliwości, otoczenie) | `skrypty/02_analiza.py` |
| [`miejscowosci.geojson`](miejscowosci.geojson) | Mapa punktów z oceną (GitHub pokazuje ją jako interaktywną mapę) | `skrypty/03_ocena.py` |
| [`warstwy.geojson`](warstwy.geojson) | Mapa: drogi ekspresowe (istniejące i w budowie), linie WN, turbiny wiatrowe, pas i korytarze lotniska | `skrypty/02_analiza.py` |
| [`ceny_gminy.csv`](ceny_gminy.csv) | Ceny działek budowlanych w gminach (oferty i transakcje), ze źródłami | zebrane ręcznie |
| [`ceny_miejscowosci.csv`](ceny_miejscowosci.csv) | Ceny dla 30 miejscowości (oferty i transakcje), ze źródłami; dla części tanich wsi tylko 1–3 oferty | zebrane ręcznie |
| [`plany_ogolne.csv`](plany_ogolne.csv) | Status planów ogólnych gmin (ważny dla warunków zabudowy) | zebrane ręcznie |
| [`oferty.csv`](oferty.csv) | Wybrane ręcznie ogłoszenia działek z linkami i datą sprawdzenia (czyta je strona www) | zebrane ręcznie |
| [`parametry.json`](parametry.json) | Budżet, progi „mieści się / na granicy”, wagi i faworyci użyte w ocenie (czyta je strona www) | `skrypty/03_ocena.py` |
| [`dzialki.csv`](dzialki.csv) | Sprawdzone konkretne działki ewidencyjne: granice, wysokość, odległości, sieci, MPZP, powódź | `skrypty/04_dzialka.py` |

Kolory na mapie `miejscowosci.geojson`: ciemnozielony ≥ 82 pkt, jasnozielony 78–81, żółty 74–77,
pomarańczowy 70–73, czerwony < 70, szary = dzielnica Bydgoszczy lub przysiółek poza rankingiem.
Gwiazdki to Strzelce Górne i Smerzyn. Kropka w znaczniku oznacza, że typowa cena mieści się w budżecie
ok. 100 zł/m² (do 110 zł/m²), a pusty okrąg, że jest na granicy (111–130 zł/m²).

## Najważniejsze kolumny `metryki_miejscowosci.csv`

Wskaźniki z dopiskiem `_proc_` to odsetek punktów adresowych wsi (czyli miejsc, gdzie ludzie
faktycznie mieszkają) spełniających warunek. `_med_m` to mediana odległości adresów w metrach.

| Kolumna | Znaczenie |
|---|---|
| `adresy` | liczba punktów adresowych (miara wielkości wsi) |
| `lat`, `lon` | mediana położenia adresów |
| `min_do_centrum`, `km_do_centrum_droga` | czas [min] i długość [km] przejazdu do Starego Rynku (model sieci drogowej, poza szczytem, z doliczonymi 2 min) |
| `min_do_lotniska`, `km_do_lotniska_droga` | to samo do terminalu lotniska BZG |
| `S_med_m`, `S_proc_300m`, `S_proc_600m` | drogi ekspresowe (S5, S10): odległość i odsetek adresów do 300 / 600 m |
| `S_budowa_med_m`, `S_budowa_proc_600m` | drogi ekspresowe w budowie (S10 Bydgoszcz–Toruń) |
| `DK_med_m`, `DK_proc_150m` | drogi krajowe (np. DK10, DK25) |
| `DW_med_m`, `DW_proc_100m` | drogi wojewódzkie |
| `kolej_med_m`, `kolej_proc_300m` | czynne linie kolejowe |
| `lotn_korytarz_proc` | adresy w korytarzu podejść/odlotów: do 12 km za końcem pasa i do 1,5 km od jego przedłużonej osi |
| `lotn_blisko_proc` | adresy w strefie najniższych przelotów: do 5 km za końcem pasa i do 1 km od osi |
| `rzeka`, `rzeka_km` | najbliższa duża rzeka (Wisła, Brda, Noteć) i odległość |
| `wys_nad_rzeka_med` | mediana wysokości adresów nad poziomem wody w najbliższym punkcie rzeki [m] |
| `nisko_nad_rzeka_3m_proc` | adresy do 1,5 km od rzeki i najwyżej 3 m nad jej poziomem (możliwe zalewanie) |
| `nisko_nad_rzeka_6m_proc` | adresy do 3 km od rzeki i najwyżej 6 m nad jej poziomem (do sprawdzenia) |
| `krawedz_doliny_proc` | adresy, przy których teren opada o ≥ 25 m w promieniu ok. 400 m (skarpy, ryzyko osuwisk) |
| `kanal_med_m` | odległość od Kanału Bydgoskiego / Górnego Kanału Noteci |
| `linia_WN_proc_100m`, `linia_WN_med_m` | linie wysokiego napięcia: adresy do 100 m, mediana odległości |
| `wiatraki_2km` | turbiny wiatrowe do 2 km od środka wsi |
| `duze_bud_gosp_1km`, `chlewnie_1500m` | duże budynki gospodarskie (≥ 1500 m²) do 1 km, chlewnie (≥ 400 m²) do 1,5 km |
| `przemysl_bud_1km`, `przemysl_teren_km` | duże hale przemysłowe do 1 km, odległość od terenu przemysłowego ≥ 5 ha |
| `kopalnia_km`, `wysypisko_km`, `wojsko_km` | odległości od kopalni kruszywa, składowiska odpadów, terenu wojskowego |
| `las_proc_1km` | udział lasu w promieniu 1 km |
| `jezioro`, `jezioro_km` | najbliższe jezioro (> 2 ha) |
| `stacja`, `stacja_km` | najbliższa stacja / przystanek kolejowy |
| `ochrona_przyrody` | park krajobrazowy, rezerwat itp. obejmujący środek wsi |
| `szkola_km` … `lekarz_km` | odległości do usług (dane POI mogą być niepełne) |

## Kolumny `ranking.csv`

`ocena_cena`, `ocena_halas`, `ocena_woda_teren`, `ocena_dojazd`, `ocena_inne` to oceny cząstkowe
0–100 (więcej = lepiej); `ocena_laczna` to ich średnia ważona (25/25/15/25/10 %).
`ocena_profil_dojazd` i `ocena_profil_cisza_cena` to te same oceny przy innych wagach.
Kolumny `kara_*` pokazują, skąd biorą się punkty ujemne za hałas. `atut_otoczenie` (las, jezioro)
nie wchodzi do oceny łącznej. `uwagi` to ręczne notatki z researchu (np. planowana droga, ferma).

`budzet` mówi, jak typowa cena (`cena_zl_m2`) ma się do budżetu ok. 100 zł/m²: „mieści się” (do 110 zł/m²),
„na granicy” (111–130 zł/m²) albo „ponad budżet”. `cena_vs_budzet_proc` to różnica w procentach,
a `miejsce_w_budzecie` to miejsce wśród miejscowości, które mieszczą się w budżecie (według oceny łącznej).
Budżet i progi ustawia się w `skrypty/03_ocena.py` (`BUDZET_ZL_M2`, `MIESCI_SIE_DO`, `NA_GRANICY_DO`).

## Kolumny `oferty.csv`

Jeden wiersz to jedno ogłoszenie. Cenę za m² i ocenę wobec budżetu liczy strona www (te same progi co
w `parametry.json`), więc w pliku są tylko dane z ogłoszenia.

| Kolumna | Znaczenie |
|---|---|
| `sprawdzono` | data sprawdzenia ogłoszenia (RRRR-MM-DD) |
| `gmina`, `miejscowosc` | jak w `ranking.csv` (strona łączy ofertę z miejscowością) |
| `powierzchnia_m2`, `cena_zl` | z ogłoszenia; przy „ok.” w uwagach powierzchnia jest wyliczona z ceny i ceny za m² |
| `podstawa_zabudowy` | `MPZP`, `WZ`, `pozwolenie na budowę`, `brak` (ogłoszenie podaje, że nie ma ani planu, ani WZ) albo `brak informacji`; do potwierdzenia w gminie lub starostwie |
| `media` | uzbrojenie według ogłoszenia |
| `sprzedajacy` | `biuro`, `właściciel` albo `nie ustalono` |
| `biuro`, `biuro_profil` | nazwa biura i link do jego profilu, jeśli są znane |
| `portal`, `url` | gdzie jest ogłoszenie |
| `uwagi` | ważne szczegóły z ogłoszenia i rzeczy do sprawdzenia |
| `zrodlo` | `portal` (sprawdzone na stronie ogłoszenia: na portalu albo na stronie biura) albo `wyszukiwarka` (znane tylko z wyników wyszukiwania, np. z Otodom, który blokuje automatyczne sprawdzanie; od 13.12.2026 takich ogłoszeń nie dopisuję, bo szybko się dezaktualizują) |

## Licencje i atrybucja

Wskaźniki policzono z danych:
[Overture Maps Foundation](https://overturemaps.org) (wydanie 2026-11-18.0), w tym
© współtwórcy [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) oraz punkty adresowe
z państwowego rejestru granic (PRG, GUGiK);
Copernicus DEM GLO-30 © DLR e.V. 2010–2014 i © Airbus Defence and Space GmbH 2014–2018,
udostępniony w ramach programu Copernicus przez Unię Europejską i ESA.
Ceny i statusy planów pochodzą z serwisów podanych w kolumnach `zrodla`.

## Kolumny `dzialki.csv`

Jeden wiersz na działkę ewidencyjną sprawdzoną skryptem `skrypty/04_dzialka.py` (usługi Geoportalu
i ISOK oraz mapa OSM). Ortofotomapy z granicami działek są w [`../ilustracje/`](../ilustracje/).
Odległości są mierzone od granicy działki i są przybliżone (kafle OSM ok. 1,4 m na piksel, obrazy GESUT
0,6 m na piksel). Puste pole odległości znaczy: brak w zasięgu pomiaru.

| Kolumna | Znaczenie |
|---|---|
| `identyfikator`, `dzialka`, `obreb`, `gmina`, `powiat` | identyfikator działki z ewidencji (TERYT gminy, numer obrębu, numer działki) i jej opis z usługi ULDK |
| `miejscowosc`, `adres_m` | miejscowość najbliższego punktu adresowego PRG i odległość od niego [m] |
| `miejsce_w_rankingu` | miejsce tej miejscowości w `ranking.csv` |
| `pole_m2`, `szerokosc_m`, `dlugosc_m` | powierzchnia z granic działki (może się różnić od ewidencji o ok. 0,3 %), najkrótszy i najdłuższy bok |
| `lat`, `lon` | środek działki (WGS84) |
| `wys_min_m`, `wys_max_m` | najniższy i najwyższy punkt (narożniki i środek) według NMT GUGiK [m n.p.m.] |
| `jezioro_m`, `jezioro_wys_m` | odległość od największego zbiornika wodnego na mapie OSM w promieniu ok. 0,9 km i wysokość jego lustra według NMT |
| `woda_m`, `las_m`, `budynek_m` | odległość od najbliższej wody (≥ 150 m²), lasu i budynku na mapie OSM; oczek wodnych spoza OSM tu nie ma |
| `uzytek` | oznaczenie użytku z ewidencji, jeśli powiat udostępnia je w usłudze (dla powiatu żnińskiego puste) |
| `wodociag_m`, `kanalizacja_m`, `energetyka_m`, `gaz_m` | odległość od najbliższego przewodu w GESUT do 300 m (przewód może być przyłączem przy sąsiednim domu, a nie siecią w drodze: sprawdź na mapie) |
| `mpzp`, `mpzp_m` | czy działka jest objęta MPZP i odległość od najbliższej granicy planu (do 3 km) |
| `powodz_m` | odległość od obszaru zagrożenia powodziowego z map ISOK (do 4 km) |
| `droga_ekspresowa_km`, `linia_WN_km`, `turbina_km`, `lotnisko_km` | odległości od warstw z `warstwy.geojson` (lotnisko: pas, korytarze i strefy niskich przelotów) |
| `sprawdzono` | data pomiaru |

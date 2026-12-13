"""Ocena i ranking miejscowości (działka budowlana w okolicach Bydgoszczy).

Łączy wskaźniki przestrzenne (dane/metryki_miejscowosci.csv, z 02_analiza.py) z ręcznie
zebranymi cenami (dane/ceny_*.csv) i statusem planów ogólnych gmin (dane/plany_ogolne.csv).

Każde kryterium dostaje ocenę 0-100 (więcej = lepiej), a ocena łączna to średnia ważona.
Wagi i progi są celowo proste i jawne - zmień je w słowniku WAGI lub w funkcjach poniżej,
jeśli coś jest dla Ciebie ważniejsze (np. tylko cisza i cena).

Budżet (BUDZET_ZL_M2, wytyczne w CLAUDE.md) nie zmienia oceny łącznej: każda miejscowość dostaje
etykietę "mieści się" / "na granicy" / "ponad budżet" i osobne miejsce w rankingu tych, które się mieszczą.

Użycie: python3 03_ocena.py [katalog_dane]   (domyślnie: ../dane względem skryptu)
"""
import sys, os, json
import numpy as np
import pandas as pd

DANE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dane")

STAN_NA = "grudzień 2026"  # data cen i statusów planów (pokazywana na stronie www)
WAGI = {"cena": 0.25, "halas": 0.25, "woda_teren": 0.15, "dojazd": 0.25, "inne": 0.10}
ULUBIONE = {"Strzelce Górne", "Smerzyn"}
MIN_ADRESOW = 30          # mniejsze przysiółki są w tabeli, ale poza rankingiem (mało danych)

# Budżet: ok. 100 zł/m². Ceny w danych to typowe ceny miejscowości, a pojedyncze działki bywają
# o 20-30 % tańsze lub droższe, dlatego są dwa progi.
BUDZET_ZL_M2 = 100
MIESCI_SIE_DO = 1.10      # cena typowa do +10 % budżetu: mieści się
NA_GRANICY_DO = 1.30      # do +30 %: na granicy (trzeba szukać tańszych ofert w tej miejscowości)

m = pd.read_csv(os.path.join(DANE, "metryki_miejscowosci.csv"))
cg = pd.read_csv(os.path.join(DANE, "ceny_gminy.csv"))
cm = pd.read_csv(os.path.join(DANE, "ceny_miejscowosci.csv"))
po = pd.read_csv(os.path.join(DANE, "plany_ogolne.csv"))

# ------------------------------------------------------------------ cena (zł/m², orientacyjnie)
m["gmina_cen"] = m.gmina.replace({"Bydgoszcz (dzielnica)": "Bydgoszcz (miasto)"})
m.loc[m.gmina.str.startswith("Bydgoszcz"), "gmina_cen"] = "Bydgoszcz (miasto)"
cena_g = dict(zip(cg.gmina, cg.cena_typowa))
cena_m = {(r.gmina, r.miejscowosc): r.cena_typowa for r in cm.itertuples()}
m["cena_zl_m2"] = [cena_m.get((g, n), cena_g.get(gc)) for g, n, gc in zip(m.gmina, m.miejscowosc, m.gmina_cen)]
m["cena_zrodlo"] = ["miejscowość" if (g, n) in cena_m else "średnia gminy"
                    for g, n in zip(m.gmina, m.miejscowosc)]
m["cena_vs_budzet_proc"] = (100 * (m.cena_zl_m2 / BUDZET_ZL_M2 - 1)).round().astype(int)
m["budzet"] = np.select([m.cena_zl_m2 <= BUDZET_ZL_M2 * MIESCI_SIE_DO, m.cena_zl_m2 <= BUDZET_ZL_M2 * NA_GRANICY_DO],
                        ["mieści się", "na granicy"], "ponad budżet")


def clip(x):
    return np.clip(x, 0, 100)


# 80 zł/m² -> 100 pkt, 330 zł/m² -> 0 pkt (liniowo)
m["ocena_cena"] = clip(100 * (330 - m.cena_zl_m2) / (330 - 80))

# ------------------------------------------------------------------ hałas (kary w punktach)
# odsetek adresów w danej strefie x waga; strefa bliska lotniska liczy się podwójnie (korytarz + blisko)
m["kara_S"] = 0.7 * m.S_proc_300m + 0.35 * (m.S_proc_600m - m.S_proc_300m)
m["kara_S_budowa"] = 0.5 * m.S_budowa_proc_600m
m["kara_DK_DW"] = 0.4 * m.DK_proc_150m + 0.25 * m.DW_proc_100m
m["kara_kolej"] = 0.3 * m.kolej_proc_300m
m["kara_lotnisko"] = 0.25 * m.lotn_korytarz_proc + 0.35 * m.lotn_blisko_proc
m["ocena_halas"] = clip(100 - m[["kara_S", "kara_S_budowa", "kara_DK_DW", "kara_kolej", "kara_lotnisko"]].sum(axis=1))

# ------------------------------------------------------------------ woda i teren
# nisko nad rzeką (<=3 m w pasie 1,5 km) = potencjalne zalewanie; 3-6 m = do sprawdzenia;
# adresy przy krawędzi doliny (spadek >=25 m w ~400 m) = osuwiska / skarpy
m["ocena_woda_teren"] = clip(100 - (1.0 * m.nisko_nad_rzeka_3m_proc
                                    + 0.4 * (m.nisko_nad_rzeka_6m_proc - m.nisko_nad_rzeka_3m_proc)
                                    + 0.5 * m.krawedz_doliny_proc))

# ------------------------------------------------------------------ dojazd (poza szczytem, model)
oc_c = clip(100 * (45 - m.min_do_centrum) / (45 - 15))
oc_l = clip(100 * (45 - m.min_do_lotniska) / (45 - 10))
m["ocena_dojazd"] = 0.7 * oc_c + 0.3 * oc_l

# ------------------------------------------------------------------ inne uciążliwości i braki
kara = (0.5 * m.linia_WN_proc_100m
        + 6 * m.wiatraki_2km.clip(upper=5)
        + 10 * m.chlewnie_1500m.clip(upper=2)
        + 3 * m.duze_bud_gosp_1km.clip(upper=5)
        + 15 * (m.kopalnia_km < 1.5) + 20 * (m.wysypisko_km < 2) + 10 * (m.wojsko_km < 1.5)
        + 10 * (m.przemysl_teren_km < 1)
        + 5 * (m.szkola_km > 4) + 5 * (m.sklep_km > 3))
m["ocena_inne"] = clip(100 - kara)

# ------------------------------------------------------------------ atut: otoczenie (poza oceną łączną)
m["atut_otoczenie"] = (60 * m.las_proc_1km.clip(upper=70) / 70
                       + 40 * np.select([m.jezioro_km <= 1, m.jezioro_km <= 3], [1.0, 0.5], 0)).round()

# ------------------------------------------------------------------ ocena łączna (+ warianty wag)
# Warianty pokazują, czy ranking jest odporny na to, co komu jest ważniejsze.
PROFILE = {
    "dojazd": {"cena": 0.20, "halas": 0.20, "woda_teren": 0.10, "dojazd": 0.40, "inne": 0.10},
    "cisza_cena": {"cena": 0.30, "halas": 0.35, "woda_teren": 0.15, "dojazd": 0.10, "inne": 0.10},
}
m["ocena_laczna"] = sum(w * m[f"ocena_{k}"] for k, w in WAGI.items())
for p, wagi in PROFILE.items():
    m[f"ocena_profil_{p}"] = sum(w * m[f"ocena_{k}"] for k, w in wagi.items())
sumy = ["ocena_laczna"] + [f"ocena_profil_{p}" for p in PROFILE]
surowe = m[sumy].copy()          # niezaokrąglone sumy - do ustalania kolejności
for c in [c for c in m.columns if c.startswith(("ocena_", "kara_"))]:
    m[c] = m[c].round(0).astype(int)

# ------------------------------------------------------------------ status planistyczny
st = dict(zip(po.gmina, po.status_planu_ogolnego))
m["plan_ogolny"] = m.gmina_cen.map(st).fillna("brak danych")
m["uwaga_planistyczna"] = np.where(
    m.plan_ogolny.str.startswith("uchwalony"),
    "nowe WZ tylko w obszarze uzupełnienia zabudowy z planu ogólnego; najpewniej działka w MPZP",
    "nowe WZ obecnie niemożliwe - kupuj działkę w MPZP albo z ważną decyzją WZ / pozwoleniem na budowę")

# ręczne uwagi z researchu (rzeczy, których nie widać w danych mapowych) - patrz RAPORT.md
KORYTARZ_LOTNISKA = "W korytarzu podejść/odlotów lotniska BZG."
TOWAROWA_DK25 = "Linia kolejowa (także pociągi towarowe) i DK25 - wybieraj działki z dala od torów i drogi."
FERMA_DROBIU = "Spór o przemysłową fermę drobiu (plan >13 mln brojlerów/rok) - sprawdź status w BIP Łabiszyna."
UWAGI = {
    "Olimpin": "Chlewnie 1,2-1,5 km na S/SE, obory ok. 2,7 km na W (dane OSM); S10 w budowie ok. 2,8 km na N; "
               "oferty od ok. 87 zł/m², więc w budżecie tylko tańsze działki.",
    "Brzoza": "Budowa S10 i obwodnicy Brzozy (nowy przebieg DK25); DK25 i kolej przy wsi.",
    "Prądocin": "Kopalnia kruszywa ok. 1 km.",
    "Kobylarnia": "Kopalnie kruszywa ok. 1 km; część zabudowy nisko w dolinie Noteci.",
    "Nowe Smolno": "Zabudowa nisko nad Notecią - sprawdź mapy ISOK.",
    "Dziemionna": TOWAROWA_DK25, "Januszkowo": TOWAROWA_DK25, "Nowa Wieś Wielka": TOWAROWA_DK25,
    "Chmielniki": TOWAROWA_DK25,
    "Kruszyn": "Planowana S10 Bydgoszcz-Wyrzysk (wariant 7) ma węzeł 'Kruszyn' - sprawdź przebieg.",
    "Ślesin": "Planowany węzeł S10 'Ślesin'.",
    "Otorowo": "Zasięg skażenia wód podziemnych po Zachemie (studnie) - tylko woda z wodociągu.",
    "Strzelce Górne": "Linie 110 kV i linia najwyższego napięcia przy wsi; DW przez wieś; krawędź doliny Wisły "
                      "na wschodnim skraju; MPZP z 2016 r. (XIII/163/2016, XIII/164/2016); najtańsze oferty "
                      "ok. 138 zł/m², czyli też ponad budżet.",
    "Smerzyn": "Nie znaleziono MPZP - tylko działki z ważną decyzją WZ; jezioro i las; usługi w Łabiszynie (ok. 4 km); "
               "działki przy samym jeziorze (220-480 zł/m²) są ponad budżet.",
    "Wielki Sosnowiec": FERMA_DROBIU, "Pszczółczyn": FERMA_DROBIU, "Władysławowo": FERMA_DROBIU,
    "Białe Błota": KORYTARZ_LOTNISKA, "Trzciniec": KORYTARZ_LOTNISKA, "Murowaniec": KORYTARZ_LOTNISKA,
    "Lipniki": KORYTARZ_LOTNISKA, "Kruszyn Krajeński": KORYTARZ_LOTNISKA,
    "Strzelce Dolne": "Nadwiślański Park Krajobrazowy (ograniczenia zabudowy); dolina Wisły.",
    "Ostromecko": "Nadwiślański Park Krajobrazowy (ograniczenia zabudowy); skarpy doliny Wisły.",
}
m["uwagi"] = m.miejscowosc.map(UWAGI).fillna("")

m["typ"] = np.where(m.gmina.str.startswith("Bydgoszcz"), "dzielnica miasta (odniesienie)",
                    np.where(m.adresy < MIN_ADRESOW, "przysiółek (poza rankingiem)", "miejscowość"))
ranked = m.typ == "miejscowość"
w_budzecie = ranked & (m.budzet == "mieści się")
for kol, src, maska in (("miejsce_w_rankingu", "ocena_laczna", ranked),
                        ("miejsce_profil_dojazd", "ocena_profil_dojazd", ranked),
                        ("miejsce_profil_cisza_cena", "ocena_profil_cisza_cena", ranked),
                        ("miejsce_w_budzecie", "ocena_laczna", w_budzecie)):
    # kolejność wg niezaokrąglonej sumy (zaokrąglone oceny mogą remisować)
    order = surowe.loc[maska, src].sort_values(ascending=False).index
    m[kol] = pd.Series(range(1, len(order) + 1), index=order).astype("Int64")

cols = ["miejsce_w_rankingu", "gmina", "miejscowosc", "typ", "adresy", "ocena_laczna", "ocena_cena",
        "ocena_halas", "ocena_woda_teren", "ocena_dojazd", "ocena_inne", "atut_otoczenie",
        "ocena_profil_dojazd", "miejsce_profil_dojazd", "ocena_profil_cisza_cena", "miejsce_profil_cisza_cena",
        "cena_zl_m2", "cena_zrodlo", "budzet", "cena_vs_budzet_proc", "miejsce_w_budzecie",
        "min_do_centrum", "min_do_lotniska", "plan_ogolny", "uwaga_planistyczna", "uwagi",
        "kara_S", "kara_S_budowa", "kara_DK_DW", "kara_kolej", "kara_lotnisko", "lat", "lon"]
out = m.sort_values(["miejsce_w_rankingu", "ocena_laczna"], ascending=[True, False], na_position="last")[cols]
out.to_csv(os.path.join(DANE, "ranking.csv"), index=False)

# ------------------------------------------------------------------ GeoJSON z punktami (mapa na GitHubie)
def kolor(s):
    # progi dobrane do rozkładu ocen (większość miejscowości ma 65-87 pkt)
    return "#1a9850" if s >= 82 else "#91cf60" if s >= 78 else "#fee08b" if s >= 74 else "#fc8d59" if s >= 70 else "#d73027"


feats = []
for r in m.to_dict("records"):
    props = {
        "Miejscowość": r["miejscowosc"], "Gmina": r["gmina"],
        "Miejsce w rankingu": None if pd.isna(r["miejsce_w_rankingu"]) else int(r["miejsce_w_rankingu"]),
        "Ocena łączna (0-100)": int(r["ocena_laczna"]),
        "Cena / hałas / woda / dojazd / inne": f'{r["ocena_cena"]} / {r["ocena_halas"]} / {r["ocena_woda_teren"]} / {r["ocena_dojazd"]} / {r["ocena_inne"]}',
        "Cena orientacyjna [zł/m²]": int(r["cena_zl_m2"]),
        f"Cena a budżet {BUDZET_ZL_M2} zł/m²": f'{r["budzet"]} ({r["cena_vs_budzet_proc"]:+d} %)',
        "Miejsce wśród mieszczących się w budżecie":
            None if pd.isna(r["miejsce_w_budzecie"]) else int(r["miejsce_w_budzecie"]),
        "Dojazd do centrum [min]": r["min_do_centrum"], "Dojazd na lotnisko [min]": r["min_do_lotniska"],
        "Adresy w 600 m od drogi S [%]": int(r["S_proc_600m"]),
        "Adresy w korytarzu lotniska [%]": int(r["lotn_korytarz_proc"]),
        "Adresy ≤3 m nad rzeką [%]": int(r["nisko_nad_rzeka_3m_proc"]),
        "Adresy ≤100 m od linii WN [%]": int(r["linia_WN_proc_100m"]),
        "Las w promieniu 1 km [%]": int(r["las_proc_1km"]),
        "Plan ogólny gminy": r["plan_ogolny"], "Typ": r["typ"], "Uwagi": r["uwagi"],
        "marker-color": "#888888" if r["typ"] != "miejscowość" else kolor(r["ocena_laczna"]),
        "marker-size": "large" if r["miejscowosc"] in ULUBIONE else "medium" if r["typ"] == "miejscowość" else "small",
    }
    if r["miejscowosc"] in ULUBIONE:
        props["marker-symbol"] = "star"
    elif r["typ"].startswith("dzielnica"):
        props["marker-symbol"] = "building"
    elif r["budzet"] == "mieści się":
        props["marker-symbol"] = "circle"
    elif r["budzet"] == "na granicy":
        props["marker-symbol"] = "circle-stroked"
    feats.append({"type": "Feature", "properties": props,
                  "geometry": {"type": "Point", "coordinates": [round(r["lon"], 5), round(r["lat"], 5)]}})
with open(os.path.join(DANE, "miejscowosci.geojson"), "w", encoding="utf-8") as f:
    json.dump({"type": "FeatureCollection", "features": feats}, f, ensure_ascii=False, indent=1)

# ------------------------------------------------------------------ parametry (dla strony www w strona/)
with open(os.path.join(DANE, "parametry.json"), "w", encoding="utf-8") as f:
    json.dump({"stan_na": STAN_NA, "budzet_zl_m2": BUDZET_ZL_M2,
               "miesci_sie_do_zl_m2": round(BUDZET_ZL_M2 * MIESCI_SIE_DO),
               "na_granicy_do_zl_m2": round(BUDZET_ZL_M2 * NA_GRANICY_DO),
               "wagi": WAGI, "profile": PROFILE, "ulubione": sorted(ULUBIONE), "min_adresow": MIN_ADRESOW},
              f, ensure_ascii=False, indent=1)
    f.write("\n")

pd.set_option("display.width", 220)
print(out[out.typ == "miejscowość"][["miejsce_w_rankingu", "gmina", "miejscowosc", "ocena_laczna", "ocena_cena",
                                     "ocena_halas", "ocena_woda_teren", "ocena_dojazd", "ocena_inne",
                                     "atut_otoczenie", "cena_zl_m2", "budzet", "plan_ogolny"]].to_string(index=False))
print(f"\nW budżecie {BUDZET_ZL_M2} zł/m² (cena typowa do {BUDZET_ZL_M2 * MIESCI_SIE_DO:.0f} zł/m²):")
print(out[out.miejsce_w_budzecie.notna()].sort_values("miejsce_w_budzecie")[
    ["miejsce_w_budzecie", "miejsce_w_rankingu", "gmina", "miejscowosc", "ocena_laczna", "cena_zl_m2",
     "min_do_centrum", "min_do_lotniska", "plan_ogolny"]].to_string(index=False))

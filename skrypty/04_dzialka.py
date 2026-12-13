"""Sprawdzenie konkretnych działek ewidencyjnych w usługach Geoportalu i ISOK oraz na mapie OSM.

Dla każdej działki zapisuje wiersz w dane/dzialki.csv (kolumny w dane/README.md): obręb, powierzchnię
z granic, wymiary, wysokość terenu, odległości od wody, lasu, budynków i adresów, od sieci uzbrojenia
(GESUT), obszarów zagrożenia powodziowego, MPZP i warstw z dane/warstwy.geojson. Rysuje też dwie
ortofotomapy z granicami działek (z bliska z mapą ewidencyjną i szerszą okolicę) do katalogu ilustracji.

Użycie:
  python3 skrypty/04_dzialka.py dane ilustracje 041904_5.0016.409/34 041904_5.0016.409/35

Usługi (publiczne, bez klucza): uldk.gugik.gov.pl (granice działek), services.gugik.gov.pl (NMT
i adresy PRG), mapy.geoportal.gov.pl (ortofotomapa i MPZP), integracja.gugik.gov.pl (ewidencja
i GESUT; przekierowuje na serwery integracja01/02.gugik.gov.pl i serwer powiatu), wody.isok.gov.pl
(mapy zagrożenia powodziowego) i tile.openstreetmap.org (kafle OSM).

To pomiary przybliżone: odległości od wody, lasu i budynków są mierzone na kafelkach OSM (kolory
stylu OSM Carto, ok. 1,4 m na piksel), a od sieci na obrazach GESUT (0,6 m na piksel). Oczek
wodnych, których nie ma w OSM, skrypt nie widzi: sprawdź je na ortofotomapie.
"""
import csv
import io
import json
import math
import os
import sys
import time
import urllib.parse
import urllib.request
from datetime import date

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer
from scipy import ndimage
from shapely import wkt
from shapely.geometry import Point, shape
from shapely.ops import nearest_points, transform, unary_union

UA = {"User-Agent": "land-finder/1.0 (https://github.com/imrahil/land-finder)"}
TO_84 = Transformer.from_crs(2180, 4326, always_xy=True)
TO_92 = Transformer.from_crs(4326, 2180, always_xy=True)
ORTO = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution"
KIEG = "https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaEwidencjiGruntow"
KIUT = "https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaUzbrojeniaTerenu"
MPZP = "https://mapy.geoportal.gov.pl/wss/ext/KrajowaIntegracjaMiejscowychPlanowZagospodarowaniaPrzestrzennego"
ISOK = "https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS"
SIECI = {"wodociag_m": "przewod_wodociagowy", "kanalizacja_m": "przewod_kanalizacyjny",
         "energetyka_m": "przewod_elektroenergetyczny", "gaz_m": "przewod_gazowy"}
# Kolory stylu OSM Carto (z tolerancją): woda, las, budynki.
OSM_KOLORY = {"woda": ((170, 211, 223), 18), "las": ((173, 209, 158), 14), "budynek": ((217, 208, 201), 10)}
KOLUMNY = ["identyfikator", "dzialka", "obreb", "gmina", "powiat", "miejscowosc", "miejsce_w_rankingu",
           "pole_m2", "szerokosc_m", "dlugosc_m", "lat", "lon", "wys_min_m", "wys_max_m",
           "jezioro_m", "jezioro_wys_m", "woda_m", "las_m", "budynek_m", "adres_m", "uzytek",
           "wodociag_m", "kanalizacja_m", "energetyka_m", "gaz_m", "mpzp", "mpzp_m", "powodz_m",
           "droga_ekspresowa_km", "linia_WN_km", "turbina_km", "lotnisko_km", "sprawdzono"]


def pobierz(url, params=None, proby=3):
    """GET z prostym ponawianiem (usługi Geoportalu czasem nie odpowiadają za pierwszym razem)."""
    full = url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params) if params else url

    for proba in range(proby):
        try:
            return urllib.request.urlopen(urllib.request.Request(full, headers=UA), timeout=120).read()
        except Exception:
            if proba == proby - 1:
                raise

            time.sleep(3 * (proba + 1))


def uldk(identyfikator):
    """Granica działki (EPSG:2180) i jej opis z usługi ULDK."""
    txt = pobierz("https://uldk.gugik.gov.pl/", {"request": "GetParcelById", "id": identyfikator,
                  "result": "geom_wkt,teryt,voivodeship,county,commune,region,parcel", "srid": "2180"}).decode()
    linie = txt.strip().splitlines()

    if linie[0].strip() != "0":
        raise SystemExit(f"ULDK nie zna działki {identyfikator}: {txt[:200]}")

    geom_wkt, teryt, _woj, powiat, gmina, obreb, nr = linie[1].split("|")

    return {"geom": wkt.loads(geom_wkt.split(";", 1)[1]), "teryt": teryt, "powiat": powiat,
            "gmina": gmina, "obreb": obreb, "dzialka": nr}


def wysokosci(punkty):
    """Wysokości z NMT GUGiK (m n.p.m.); usługa przyjmuje współrzędne w kolejności północ, wschód."""
    lista = ",".join(f"{y:.1f} {x:.1f}" for x, y in punkty)
    txt = pobierz("https://services.gugik.gov.pl/nmt/", {"request": "GetHByPointList", "list": lista}).decode()

    return [float(v.split()[-1]) for v in txt.strip().split(",")]


def wms(url, warstwy, bbox, px, wersja="1.1.1", fmt="image/png"):
    """Obraz WMS (RGBA) dla prostokąta w EPSG:2180."""
    q = {"SERVICE": "WMS", "VERSION": wersja, "REQUEST": "GetMap", "LAYERS": warstwy, "STYLES": "",
         "WIDTH": px, "HEIGHT": px, "FORMAT": fmt}

    if fmt == "image/png":
        q["TRANSPARENT"] = "TRUE"

    if wersja == "1.3.0":
        q["CRS"] = "EPSG:2180"
        q["BBOX"] = f"{bbox[1]:.1f},{bbox[0]:.1f},{bbox[3]:.1f},{bbox[2]:.1f}"
    else:
        q["SRS"] = "EPSG:2180"
        q["BBOX"] = ",".join(f"{v:.1f}" for v in bbox)

    return Image.open(io.BytesIO(pobierz(url, q))).convert("RGBA")


def maska(geom, bbox, px):
    """Maska wielokąta w pikselach obrazu o zasięgu bbox."""
    s = px / (bbox[2] - bbox[0])
    m = Image.new("L", (px, px), 0)
    ImageDraw.Draw(m).polygon([((x - bbox[0]) * s, (bbox[3] - y) * s) for x, y in geom.exterior.coords], fill=1)

    return np.asarray(m).astype(bool)


def odleglosci_od(geom, bbox, px):
    """Odległość (m) każdego piksela od działki."""
    return ndimage.distance_transform_edt(~maska(geom, bbox, px)) * (bbox[2] - bbox[0]) / px


def min_odl(odl, piksele):
    return round(float(odl[piksele].min())) if piksele.any() else ""


def kafle_osm(lat, lon, z=16, r=2):
    """Mapa OSM złożona z (2r+1)² kafli wokół punktu i funkcja: piksel -> (lon, lat)."""
    n = 2 ** z
    fx = (lon + 180) / 360 * n
    fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    x0, y0 = int(fx) - r, int(fy) - r
    img = Image.new("RGB", (256 * (2 * r + 1),) * 2)

    for i in range(2 * r + 1):
        for j in range(2 * r + 1):
            png = pobierz(f"https://tile.openstreetmap.org/{z}/{x0 + i}/{y0 + j}.png")
            img.paste(Image.open(io.BytesIO(png)).convert("RGB"), (256 * i, 256 * j))

    def do_geo(px, py):
        tx, ty = x0 + px / 256, y0 + py / 256
        return tx / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ty / n))))

    def do_pikseli(lon_, lat_):
        tx = (lon_ + 180) / 360 * n
        ty = (1 - math.asinh(math.tan(math.radians(lat_))) / math.pi) / 2 * n
        return (tx - x0) * 256, (ty - y0) * 256

    return np.asarray(img).astype(int), do_geo, do_pikseli


def pomiary_osm(dzialki, lat, lon):
    """Odległości od wody, lasu i budynków na mapie OSM oraz punkt w środku największego zbiornika."""
    a, do_geo, do_pikseli = kafle_osm(lat, lon)
    mpp = 40075016 * math.cos(math.radians(lat)) / (256 * 2 ** 16)
    klasy = {k: np.abs(a - np.array(rgb)).sum(axis=2) <= tol for k, (rgb, tol) in OSM_KOLORY.items()}
    wyniki = {}

    for nr, d in dzialki.items():
        m = Image.new("L", (a.shape[1], a.shape[0]), 0)
        geom84 = transform(TO_84.transform, d["geom"])
        ImageDraw.Draw(m).polygon([do_pikseli(x, y) for x, y in geom84.exterior.coords], fill=1)
        w_srodku = np.asarray(m).astype(bool)
        odl = ndimage.distance_transform_edt(~w_srodku) * mpp
        woda = klasy["woda"] & ~w_srodku
        lab, n = ndimage.label(woda)
        pola = ndimage.sum(woda, lab, range(1, n + 1)) * mpp * mpp
        duze = [i + 1 for i, p in enumerate(pola) if p >= 150]
        najwiekszy = max(duze, key=lambda i: pola[i - 1]) if duze else None
        wyniki[nr] = {
            "woda_m": round(min(float(odl[lab == i].min()) for i in duze)) if duze else "",
            "jezioro_m": round(float(odl[lab == najwiekszy].min())) if najwiekszy else "",
            "las_m": min_odl(odl, klasy["las"] & ~w_srodku),
            "budynek_m": min_odl(odl, klasy["budynek"] & ~w_srodku),
        }

        if najwiekszy:
            wnetrze = ndimage.distance_transform_edt(lab == najwiekszy)
            py, px = np.unravel_index(int(np.argmax(wnetrze)), wnetrze.shape)
            wyniki[nr]["jezioro_punkt"] = TO_92.transform(*do_geo(px, py))
            brzeg = np.where(lab == najwiekszy, odl, np.inf)
            py, px = np.unravel_index(int(np.argmin(brzeg)), brzeg.shape)
            wyniki[nr]["jezioro_brzeg"] = TO_92.transform(*do_geo(px, py))

    return wyniki


def jest_mpzp(x, y):
    """Czy punkt leży w granicach MPZP (krajowa integracja planów miejscowych)."""
    q = {"SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetFeatureInfo", "LAYERS": "plany_granice",
         "QUERY_LAYERS": "plany_granice", "STYLES": "", "SRS": "EPSG:2180",
         "BBOX": f"{x - 25:.1f},{y - 25:.1f},{x + 25:.1f},{y + 25:.1f}", "WIDTH": 101, "HEIGHT": 101,
         "X": 50, "Y": 50, "INFO_FORMAT": "text/html", "FEATURE_COUNT": 5, "FORMAT": "image/png"}

    return "<table" in pobierz(MPZP, q).decode("utf-8", "replace").lower()


def uzytek(x, y):
    """Oznaczenie użytku z ewidencji (KIEG), o ile powiat je udostępnia w usłudze."""
    q = {"SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetFeatureInfo", "LAYERS": "dzialki,uzytki",
         "QUERY_LAYERS": "dzialki,uzytki", "STYLES": "", "SRS": "EPSG:2180",
         "BBOX": f"{x - 25:.1f},{y - 25:.1f},{x + 25:.1f},{y + 25:.1f}", "WIDTH": 101, "HEIGHT": 101,
         "X": 50, "Y": 50, "INFO_FORMAT": "text/xml", "FEATURE_COUNT": 5, "FORMAT": "image/png"}
    txt = pobierz(KIEG, q).decode("utf-8", "replace")
    i = txt.find('Name="Oznaczenie użytku"')

    if i == -1:
        return ""

    wartosc = txt[i:i + 300].split('Value="', 1)

    return wartosc[1].split('"', 1)[0].strip() if len(wartosc) > 1 else ""


def adres(x, y):
    """Najbliższy punkt adresowy PRG: miejscowość i odległość (m)."""
    txt = pobierz("https://services.gugik.gov.pl/uug/", {"request": "GetAddressReverse",
                  "location": f"POINT({x:.1f} {y:.1f})", "srid": "2180", "radius": "1000"}).decode()
    wyniki = json.loads(txt).get("results") or {}

    if not wyniki:
        return "", ""

    r = wyniki[sorted(wyniki)[0]]

    return r.get("city") or "", round(float(r.get("distance") or 0))


def odleglosci_warstwy(dane, geom):
    """Odległości (km) od dróg ekspresowych, linii WN, turbin i stref lotniska z dane/warstwy.geojson."""
    with open(os.path.join(dane, "warstwy.geojson"), encoding="utf-8") as f:
        cechy = json.load(f)["features"]

    wynik = {}
    grupy = {"droga_ekspresowa_km": ("Droga ekspresowa",), "linia_WN_km": ("Linia wysokiego napięcia",),
             "turbina_km": ("Turbina wiatrowa",), "lotnisko_km": ("Lotnisko",)}

    for kolumna, poczatki in grupy.items():
        geomy = [transform(TO_92.transform, shape(c["geometry"])) for c in cechy
                 if c["properties"]["warstwa"].startswith(poczatki) and "w budowie" not in c["properties"]["warstwa"]]
        wynik[kolumna] = round(min(g.distance(geom) for g in geomy) / 1000, 1) if geomy else ""

    return wynik


def czcionka(rozmiar, gruba=False):
    nazwa = "DejaVuSans-Bold.ttf" if gruba else "DejaVuSans.ttf"

    for katalog in ("/usr/share/fonts/truetype/dejavu", "/Library/Fonts", "C:/Windows/Fonts"):
        sciezka = os.path.join(katalog, nazwa)

        if os.path.exists(sciezka):
            return ImageFont.truetype(sciezka, rozmiar)

    return ImageFont.load_default(rozmiar)


def opis(dr, xy, tekst, font, tlo=(0, 0, 0)):
    ramka = dr.multiline_textbbox(xy, tekst, font=font, spacing=3)
    dr.rectangle((ramka[0] - 5, ramka[1] - 4, ramka[2] + 5, ramka[3] + 4), fill=tlo)
    dr.multiline_text(xy, tekst, font=font, fill=(255, 255, 255), spacing=3)


def ramka_mapy(dr, px, metrow, skala_m, zrodlo):
    """Podziałka, strzałka północy i źródło danych."""
    s = px / metrow
    f = czcionka(18)
    dr.rectangle((14, px - 40, 14 + skala_m * s, px - 32), fill=(255, 255, 255))
    opis(dr, (14, px - 28), f"{skala_m} m", f)
    dr.polygon([(px - 35, 15), (px - 50, 55), (px - 20, 55)], fill=(255, 255, 255))
    opis(dr, (px - 45, 60), "N", czcionka(18, True))
    opis(dr, (px - dr.textlength(zrodlo, font=f) - 20, px - 28), zrodlo, f)


def ilustracje(katalog, nazwa, dzialki, srodek, wyniki):
    """Ortofotomapa z mapą ewidencyjną (z bliska) i szersza okolica z odległością od jeziora."""
    os.makedirs(katalog, exist_ok=True)
    pliki = []
    cx, cy = srodek
    zrodlo = "Ortofotomapa i ewidencja: Geoportal.gov.pl (GUGiK), Starostwo Powiatowe"

    for rodzaj, pol, skala in (("blisko", 160, 50), ("okolica", 700, 200)):
        px = 1000
        bbox = (cx - pol, cy - pol, cx + pol, cy + pol)
        s = px / (2 * pol)
        img = wms(ORTO, "Raster", bbox, px, fmt="image/jpeg")

        if rodzaj == "blisko":
            img = Image.blend(img, Image.new("RGBA", img.size, (255, 255, 255, 255)), 0.35)
            img.alpha_composite(wms(KIEG, "dzialki,numery_dzialek,uzytki,kontury", bbox, px))

        dr = ImageDraw.Draw(img)

        def do_px(x, y):
            return (x - bbox[0]) * s, (bbox[3] - y) * s

        for nr, d in dzialki.items():
            dr.polygon([do_px(x, y) for x, y in d["geom"].exterior.coords], outline=(255, 40, 40), width=3)

        if rodzaj == "blisko":
            tekst = "\n".join(f"{nr}: {round(d['geom'].area)} m²" for nr, d in dzialki.items())
            opis(dr, (20, 20), tekst, czcionka(22, True), (170, 0, 0))
        else:
            nr, pierwsza = next(iter(wyniki.items()))

            if "jezioro_brzeg" in pierwsza:
                brzeg = Point(pierwsza["jezioro_brzeg"])
                start = nearest_points(dzialki[nr]["geom"], brzeg)[0]
                cel = do_px(brzeg.x, brzeg.y)
                dr.line((do_px(start.x, start.y), cel), fill=(255, 255, 0), width=3)
                opis(dr, (cel[0] - 250, cel[1] + 15),
                     f"brzeg największego zbiornika wodnego:\nok. {pierwsza['jezioro_m']} m od działki {nr}", czcionka(20))

        ramka_mapy(dr, px, 2 * pol, skala, zrodlo)
        sciezka = os.path.join(katalog, f"{nazwa}_{rodzaj}.jpg")
        img.convert("RGB").save(sciezka, quality=85)
        pliki.append(sciezka)

    return pliki


def main():
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)

    dane, katalog_ilustracji, identyfikatory = sys.argv[1], sys.argv[2], sys.argv[3:]
    dzialki = {}

    for ident in identyfikatory:
        d = uldk(ident)
        dzialki[d["dzialka"]] = d

    calosc = unary_union([d["geom"] for d in dzialki.values()])
    srodek = (calosc.centroid.x, calosc.centroid.y)
    lon, lat = TO_84.transform(*srodek)
    osm = pomiary_osm(dzialki, lat, lon)
    bbox_sieci = (srodek[0] - 300, srodek[1] - 300, srodek[0] + 300, srodek[1] + 300)
    sieci = {k: np.asarray(wms(KIUT, warstwa, bbox_sieci, 1000, "1.3.0"))[:, :, 3] > 0 for k, warstwa in SIECI.items()}
    bbox_powodz = (srodek[0] - 4000, srodek[1] - 4000, srodek[0] + 4000, srodek[1] + 4000)
    powodz = np.asarray(wms(ISOK, "NZ.Fluvial", bbox_powodz, 1000, "1.3.0"))[:, :, 3] > 0
    bbox_mpzp = (srodek[0] - 3000, srodek[1] - 3000, srodek[0] + 3000, srodek[1] + 3000)
    plany = np.asarray(wms(MPZP, "plany_granice", bbox_mpzp, 1000))[:, :, 3] > 0

    with open(os.path.join(dane, "ranking.csv"), encoding="utf-8") as f:
        ranking = {r["miejscowosc"]: r for r in csv.DictReader(f)}

    wiersze = []

    for nr, d in dzialki.items():
        g = d["geom"]
        c = g.centroid
        boki = sorted(Point(g.exterior.coords[i]).distance(Point(g.exterior.coords[i + 1]))
                      for i in range(len(g.exterior.coords) - 1))
        o = osm[nr]
        h = wysokosci([(c.x, c.y)] + list(g.exterior.coords)[:-1]
                      + ([o["jezioro_punkt"]] if "jezioro_punkt" in o else []))
        miejscowosc, adres_m = adres(c.x, c.y)
        lon_c, lat_c = TO_84.transform(c.x, c.y)
        w = {
            "identyfikator": d["teryt"], "dzialka": nr, "obreb": d["obreb"], "gmina": d["gmina"],
            "powiat": d["powiat"], "miejscowosc": miejscowosc,
            "miejsce_w_rankingu": ranking.get(miejscowosc, {}).get("miejsce_w_rankingu", ""),
            "pole_m2": round(g.area), "szerokosc_m": round(boki[0], 1), "dlugosc_m": round(boki[-1], 1),
            "lat": round(lat_c, 6), "lon": round(lon_c, 6),
            "wys_min_m": min(h[:len(g.exterior.coords)]), "wys_max_m": max(h[:len(g.exterior.coords)]),
            "jezioro_m": o["jezioro_m"], "jezioro_wys_m": h[-1] if "jezioro_punkt" in o else "",
            "woda_m": o["woda_m"], "las_m": o["las_m"], "budynek_m": o["budynek_m"], "adres_m": adres_m,
            "uzytek": uzytek(c.x, c.y), "mpzp": "tak" if jest_mpzp(c.x, c.y) else "nie",
            "mpzp_m": min_odl(odleglosci_od(g, bbox_mpzp, 1000), plany),
            "powodz_m": min_odl(odleglosci_od(g, bbox_powodz, 1000), powodz),
            "sprawdzono": date.today().isoformat(),
        }
        odl_sieci = odleglosci_od(g, bbox_sieci, 1000)
        w.update({k: min_odl(odl_sieci, m) for k, m in sieci.items()})
        w.update(odleglosci_warstwy(dane, g))
        wiersze.append(w)

    sciezka = os.path.join(dane, "dzialki.csv")
    stare = []

    if os.path.exists(sciezka):
        with open(sciezka, encoding="utf-8") as f:
            stare = [r for r in csv.DictReader(f) if r["identyfikator"] not in {w["identyfikator"] for w in wiersze}]

    with open(sciezka, "w", encoding="utf-8", newline="") as f:
        zapis = csv.DictWriter(f, fieldnames=KOLUMNY, lineterminator="\n")
        zapis.writeheader()
        zapis.writerows(sorted(stare + wiersze, key=lambda r: r["identyfikator"]))

    nazwa = "dzialki_" + "_".join(nr.replace("/", "-") for nr in dzialki)
    pliki = ilustracje(katalog_ilustracji, nazwa, dzialki, srodek, osm)

    for w in wiersze:
        print(json.dumps(w, ensure_ascii=False))

    print("Zapisano", sciezka, "oraz", ", ".join(pliki))


if __name__ == "__main__":
    main()

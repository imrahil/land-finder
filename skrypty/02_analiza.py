"""Analiza przestrzenna miejscowości wokół Bydgoszczy.

Liczy dla każdej miejscowości z listy KANDYDACI wskaźniki dotyczące:
  * dojazdu (czas przejazdu po sieci drogowej do centrum Bydgoszczy i terminalu lotniska),
  * hałasu (odległości od dróg ekspresowych, krajowych, wojewódzkich, kolei, korytarza lotniska),
  * wody/terenu (wysokość nad poziomem najbliższej dużej rzeki, bliskość krawędzi doliny),
  * uciążliwości (duże budynki inwentarskie, przemysł, kopalnie, wysypiska, wiatraki, linie WN),
  * otoczenia (las, jezioro, szkoła, sklep, apteka, stacja kolejowa, formy ochrony przyrody).

Wskaźniki "budynkowe" liczone są na punktach adresowych (PRG via Overture), więc opisują
miejsca, gdzie ludzie faktycznie mieszkają, a nie tylko punkt środka wsi.

Użycie: python3 02_analiza.py <katalog_overture> <katalog_dem> <katalog_wyjściowy>
"""
import sys, os, math, warnings
import numpy as np
import pandas as pd
import geopandas as gpd
import shapely
from shapely.geometry import Point, box
import networkx as nx
import rasterio
from rasterio.merge import merge
from scipy.ndimage import minimum_filter
from scipy.spatial import cKDTree

warnings.filterwarnings("ignore")
OV, DEMDIR, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
CRS = 2180  # PUWG 1992, metry
BBOX4326 = box(17.50, 52.85, 18.50, 53.40)

CENTRUM = (18.0003, 53.1220)    # Stary Rynek
TERMINAL = (17.9977, 53.0939)   # terminal pasażerski BZG (Overture places)

KANDYDACI = {
    "Osielsko": ["Niemcz", "Osielsko", "Myślęcinek", "Czarnówczyn", "Jagodowo", "Maksymilianowo",
                 "Niwy", "Żołędowo", "Jarużyn", "Bożenkowo", "Wilcze"],
    "Dobrcz": ["Strzelce Górne", "Strzelce Dolne", "Gądecz", "Borówno", "Nekla", "Augustowo",
               "Aleksandrowo", "Kusowo", "Hutna Wieś", "Dobrcz", "Trzeciewiec", "Kotomierz",
               "Stronno", "Włóki", "Wudzyn", "Magdalenka", "Sienno"],
    "Sicienko": ["Pawłówek", "Kruszyniec", "Szczutki", "Kruszyn", "Osówiec", "Mochle", "Dąbrówka Nowa",
                 "Zielonczyn", "Wojnowo", "Sicienko", "Strzelewo", "Kamieniec"],
    "Koronowo": ["Tryszczyn", "Wtelno", "Gościeradz", "Samociążek", "Koronowo"],
    "Dąbrowa Chełmińska": ["Ostromecko", "Strzyżawa", "Czarże", "Gzin", "Dąbrowa Chełmińska",
                           "Wałdowo Królewskie", "Bolumin", "Nowy Dwór", "Pień", "Mała Kępa"],
    "Solec Kujawski": ["Solec Kujawski", "Otorowo", "Makowiska", "Przyłubie", "Chrośna", "Wypaleniska"],
    "Nowa Wieś Wielka": ["Brzoza", "Olimpin", "Kobylarnia", "Prądocin", "Nowa Wieś Wielka",
                         "Dobromierz", "Januszkowo", "Jakubowo", "Dziemionna", "Dąbrowa Wielka",
                         "Chmielniki", "Piecki", "Nowe Smolno", "Leszyce"],
    "Białe Błota": ["Białe Błota", "Zielonka", "Lisi Ogon", "Ciele", "Przyłęki", "Prądki", "Murowaniec",
                    "Łochowo", "Kruszyn Krajeński", "Łochowice", "Trzciniec", "Lipniki", "Drzewce"],
    "Łabiszyn": ["Smerzyn", "Łabiszyn", "Łabiszyn-Wieś", "Pszczółczyn", "Władysławowo", "Annowo",
                 "Ojrzanowo", "Klotyldowo", "Oporowo", "Oporówek", "Lubostroń", "Jeżewo", "Obórznia",
                 "Kąpie", "Nowe Dąbie", "Wielki Sosnowiec", "Jeżewice", "Smogorzewo"],
    "Szubin": ["Rynarzewo", "Zamość", "Kołaczkowo", "Małe Rudy", "Tur", "Szubin"],
    "Nakło nad Notecią": ["Potulice", "Ślesin", "Występ", "Minikowo", "Gorzeń", "Nakło nad Notecią"],
}
# Dzielnice Bydgoszczy jako punkt odniesienia (adresy w promieniu 1,2 km od punktu dzielnicy).
DZIELNICE = ["Osowa Góra", "Smukała - Opławiec - Janowo", "Miedzyń-Prądy", "Stary Fordon"]


def nm(n):
    return n.get("primary") if n is not None else None


def ll2xy(lon, lat):
    p = gpd.GeoSeries([Point(lon, lat)], crs=4326).to_crs(CRS).iloc[0]
    return p.x, p.y


def read(name):
    g = gpd.read_parquet(f"{OV}/{name}.parquet")
    g = g[g.intersects(BBOX4326)]
    return g.to_crs(CRS)


print("Wczytywanie danych...", flush=True)
addr = read("address")
addr["gm"] = addr.address_levels.apply(lambda l: l[1]["value"] if l is not None and len(l) > 1 else None)
addr["loc"] = addr.address_levels.apply(lambda l: l[2]["value"] if l is not None and len(l) > 2 else None)
div = read("division")
div["nm"] = div["names"].apply(nm)
seg = read("segment")
seg["nm"] = seg["names"].apply(nm)
seg["refs"] = seg["routes"].apply(
    lambda r: sorted({x.get("ref") for x in r if x.get("ref")}) if r is not None else [])
seg["rdf"] = seg["road_flags"].apply(
    lambda r: {v for x in r for v in x["values"]} if r is not None else set())
seg["rlf"] = seg["rail_flags"].apply(
    lambda r: {v for x in r for v in x["values"]} if r is not None else set())
infra = read("infrastructure")
landuse = read("land_use")
landuse["nm"] = landuse["names"].apply(nm)
landcover = read("land_cover")
water = read("water")
water["nm"] = water["names"].apply(nm)
place = read("place")
place["nm"] = place["names"].apply(nm)
bld = read("building")
area_div = read("division_area")
area_div["nm"] = area_div["names"].apply(nm)

# ----------------------------------------------------------------------------- zbiory adresów
print("Grupowanie adresów wg miejscowości...", flush=True)
groups = []  # (gmina, nazwa, GeoDataFrame adresów)
for gm, wsie in KANDYDACI.items():
    for w in wsie:
        a = addr[(addr.gm == gm) & (addr["loc"] == w)]
        if len(a) < 5:
            print(f"  UWAGA: {w} ({gm}) ma tylko {len(a)} adresów", flush=True)
            if len(a) == 0:
                continue
        groups.append((gm, w, a))
for d in DZIELNICE:
    p = div[(div.nm == d)]
    if len(p) == 0:
        print("  brak dzielnicy", d)
        continue
    c = p.geometry.iloc[0]
    a = addr[(addr.gm == "Bydgoszcz") & (addr.distance(c) <= 1200)]
    groups.append(("Bydgoszcz (miasto)", d, a))

# ----------------------------------------------------------------------------- warstwy liniowe
roads = seg[seg.subtype == "road"].copy()
is_link = roads.apply(lambda r: ("is_link" in r.rdf) or (r.subclass == "link"), axis=1)
uc = roads.rdf.apply(lambda f: "is_under_construction" in f)


def has_ref(refs, pred):
    return any(pred(x) for x in refs)


num = lambda x: x.isdigit()
ekspres = roads[(roads["class"] == "motorway") & ~is_link & ~uc]
ekspres_bud = roads[(roads["class"] == "motorway") & uc]
dk = roads[roads["class"].isin(["trunk", "primary", "secondary"]) & ~is_link & ~uc &
           roads.refs.apply(lambda r: has_ref(r, lambda x: num(x) and len(x) <= 2))]
dw = roads[roads["class"].isin(["trunk", "primary", "secondary"]) & ~is_link & ~uc &
           roads.refs.apply(lambda r: has_ref(r, lambda x: num(x) and len(x) == 3)) &
           ~roads.index.isin(dk.index)]
rail = seg[(seg.subtype == "rail") & (seg["class"] == "standard_gauge") &
           seg.rlf.apply(lambda f: not ({"is_abandoned", "is_disused", "is_under_construction"} & f))]
power = infra[(infra["class"] == "power_line")]
wind = infra[(infra["class"] == "generator") & infra.source_tags.apply(
    lambda t: t is not None and ("generator:source", "wind") in [tuple(x) for x in t])]
wind = wind.set_geometry(wind.geometry.centroid)
stations = infra[infra["class"].isin(["railway_station", "railway_halt"])].copy()
stations["nm"] = stations["names"].apply(nm)
stations = stations.set_geometry(stations.geometry.centroid)

print(f"  ekspresowe: {len(ekspres)} odc., w budowie: {len(ekspres_bud)}, DK: {len(dk)}, DW: {len(dw)}, "
      f"kolej czynna: {len(rail)}, linie WN: {len(power)}, wiatraki: {len(wind)}, stacje: {len(stations)}",
      flush=True)


def dist_to(gdf_pts, layer):
    """Odległość [m] każdego punktu do najbliższego obiektu warstwy."""
    if len(layer) == 0:
        return np.full(len(gdf_pts), np.inf)
    tree = shapely.STRtree(layer.geometry.values)
    idx = tree.nearest(gdf_pts.geometry.values)
    return shapely.distance(gdf_pts.geometry.values, layer.geometry.values[idx])


# ----------------------------------------------------------------------------- lotnisko
rw = infra[(infra["class"] == "runway")].copy()
rw["len"] = rw.length
tx, ty = ll2xy(*TERMINAL)
rw = rw[rw.distance(Point(tx, ty)) < 3000].sort_values("len", ascending=False)
runway = rw.geometry.iloc[0]
xs, ys = runway.xy
A = np.array([xs[0], ys[0]]); B = np.array([xs[-1], ys[-1]])
if A[0] > B[0]:
    A, B = B, A  # A = zachodni koniec, B = wschodni
L = np.linalg.norm(B - A); u = (B - A) / L; nvec = np.array([-u[1], u[0]])
brg = (math.degrees(math.atan2(u[0], u[1])) + 360) % 360
print(f"  pas startowy: {L:.0f} m, kurs {brg:.0f}/{(brg+180)%360:.0f}", flush=True)


def airport_metrics(pts):
    P = np.c_[pts.geometry.x.values, pts.geometry.y.values] - A
    along = P @ u
    lat = P @ nvec
    beyond = np.where(along < 0, -along, np.where(along > L, along - L, 0.0))
    # korytarz podejść/odlotów: do 12 km od końca pasa, ±1,5 km od przedłużonej osi
    corridor = (beyond > 0) & (beyond <= 12000) & (np.abs(lat) <= 1500)
    # strefa bliska: do 5 km od końca pasa, ±1 km (najniższe przeloty)
    close = (beyond > 0) & (beyond <= 5000) & (np.abs(lat) <= 1000)
    d_rwy = shapely.distance(pts.geometry.values, runway)
    side = np.where(along < 0, "W", np.where(along > L, "E", "-"))
    return corridor, close, d_rwy, side, beyond


# ----------------------------------------------------------------------------- DEM
print("Model terenu...", flush=True)
srcs = [rasterio.open(os.path.join(DEMDIR, f)) for f in sorted(os.listdir(DEMDIR)) if f.endswith(".tif")]
dem, tr = merge(srcs, bounds=(17.50, 52.85, 18.50, 53.40))
dem = dem[0].astype("float32")
dem[dem < -100] = np.nan
px_lat = abs(tr.e) * 111320
px_lon = abs(tr.a) * 111320 * math.cos(math.radians(53.1))
ground = minimum_filter(np.nan_to_num(dem, nan=999), size=3)       # ~ grunt (min 3x3, usuwa dachy/drzewa)
win = (int(round(400 / px_lat)) * 2 + 1, int(round(400 / px_lon)) * 2 + 1)
low400 = minimum_filter(np.nan_to_num(dem, nan=999), size=win)      # najniższy punkt w promieniu ~400 m
water_lvl = minimum_filter(np.nan_to_num(dem, nan=999), size=5)     # poziom wody (min 5x5)
inv = ~tr


def sample(arr, pts4326):
    cols, rows = inv * (np.asarray(pts4326[:, 0]), np.asarray(pts4326[:, 1]))
    r = np.clip(np.floor(rows).astype(int), 0, arr.shape[0] - 1)
    c = np.clip(np.floor(cols).astype(int), 0, arr.shape[1] - 1)
    return arr[r, c]


# duże rzeki/kanały: punkty co ~60 m z poziomem wody
# Tylko rzeki naturalne (Wisła, Brda, Noteć) - kanały mają regulowany poziom wody i liczymy je osobno.
big = water[water.nm.isin(["Wisła", "Brda", "Noteć"]) & (water.subtype == "river")]
kanaly = water[water.nm.isin(["Kanał Bydgoski", "Górny Kanał Noteci", "Stary Kanał Bydgoski"])]
rp = []
for g, n in zip(big.geometry, big.nm):
    line = g.boundary if g.geom_type in ("Polygon", "MultiPolygon") else g
    if line.length == 0:
        continue
    for d in np.arange(0, line.length, 60):
        p = line.interpolate(d)
        rp.append((p.x, p.y, n))
rp = pd.DataFrame(rp, columns=["x", "y", "rzeka"])
rp_ll = gpd.GeoSeries(gpd.points_from_xy(rp.x, rp.y), crs=CRS).to_crs(4326)
rp["poziom"] = sample(water_lvl, np.c_[rp_ll.x, rp_ll.y])
rtree = cKDTree(rp[["x", "y"]].values)
print(f"  punkty rzek: {len(rp)}", flush=True)

# ----------------------------------------------------------------------------- graf drogowy
print("Graf drogowy...", flush=True)
DRIVE = {"motorway": 115, "trunk": 80, "primary": 70, "secondary": 65, "tertiary": 55,
         "unclassified": 45, "residential": 35, "living_street": 15, "service": 15}
CAPF = {"motorway": 0.95, "trunk": 0.9, "primary": 0.88, "secondary": 0.85, "tertiary": 0.85}
city_poly = area_div[(area_div.nm == "Bydgoszcz") & (area_div.subtype.isin(["county", "locality"]))].geometry.union_all()
drv = roads[roads["class"].isin(DRIVE.keys())].copy()


def access(ar):
    """Zwraca (dozwolony_przód, dozwolony_tył) dla samochodu."""
    f = b = True
    if ar is None:
        return f, b
    for rule in ar:
        if rule.get("access_type") != "denied":
            continue
        w = rule.get("when") or {}
        modes = w.get("mode")
        if modes is not None and not ({"motor_vehicle", "car", "vehicle"} & set(modes)):
            continue
        if w.get("using") is not None or w.get("during") is not None or w.get("vehicle") is not None:
            continue
        h = w.get("heading")
        if h == "backward":
            b = False
        elif h == "forward":
            f = False
        else:
            f = b = False
    return f, b


def speed_of(row, urban):
    c = row["class"]
    base = DRIVE[c]
    if "is_link" in row["rdf"] or row["subclass"] == "link":
        base = min(base, 50)
    lim = None
    if row["speed_limits"] is not None:
        best = 0
        for s in row["speed_limits"]:
            if s.get("when") is not None or s.get("max_speed") is None:
                continue
            btw = s.get("between")
            cover = 1.0 if btw is None else float(btw[1] - btw[0])
            if cover > best:
                best, lim = cover, s["max_speed"]["value"]
    v = min(lim * CAPF.get(c, 0.8), base * 1.05) if lim else base
    if urban:
        v *= 0.72 if c in ("trunk", "primary", "secondary", "tertiary") else 0.85
    return max(v, 5)


drv["urban"] = drv.geometry.centroid.within(city_poly)
G = nx.DiGraph()
node_xy = {}
for r in drv.to_dict("records"):
    fwd, bwd = access(r["access_restrictions"])
    if not (fwd or bwd):
        continue
    cons = sorted(r["connectors"], key=lambda c: c["at"]) if r["connectors"] is not None else []
    if len(cons) < 2:
        continue
    geom = r["geometry"]; Lm = geom.length
    v = speed_of(pd.Series(r), r["urban"])
    for c in cons:
        if c["connector_id"] not in node_xy:
            p = geom.interpolate(c["at"], normalized=True)
            node_xy[c["connector_id"]] = (p.x, p.y)
    for c1, c2 in zip(cons[:-1], cons[1:]):
        dist = max((c2["at"] - c1["at"]) * Lm, 0.5)
        t = dist / (v / 3.6)
        attrs = dict(t=t, d=dist, cls=r["class"], nm=r["nm"])
        if fwd:
            G.add_edge(c1["connector_id"], c2["connector_id"], **attrs)
        if bwd:
            G.add_edge(c2["connector_id"], c1["connector_id"], **attrs)
# największa silnie spójna składowa
comp = max(nx.strongly_connected_components(G), key=len)
G = G.subgraph(comp).copy()
ids = list(G.nodes)
xy = np.array([node_xy[i] for i in ids])
# węzły "dostępowe" (bez ekspresówek) do przyciągania punktów startowych
acc_nodes = set()
for a, b, dd in G.edges(data=True):
    if dd["cls"] in ("primary", "secondary", "tertiary", "unclassified", "residential", "living_street"):
        acc_nodes.add(a); acc_nodes.add(b)
acc_ids = [i for i in ids if i in acc_nodes]
acc_tree = cKDTree(np.array([node_xy[i] for i in acc_ids]))
print(f"  węzły: {G.number_of_nodes()}, krawędzie: {G.number_of_edges()}", flush=True)


def snap(x, y):
    return acc_ids[acc_tree.query([x, y])[1]]


Gr = G.reverse(copy=False)
targets = {"centrum": snap(*ll2xy(*CENTRUM)), "lotnisko": snap(tx, ty)}
routes = {}
for k, tnode in targets.items():
    pred, dist = nx.dijkstra_predecessor_and_distance(Gr, tnode, weight="t")
    routes[k] = (pred, dist)


def route(start, key):  # noqa: E302
    pred, dist = routes[key]
    if start not in dist:
        return np.nan, np.nan, ""
    t = dist[start]
    # odtworzenie ścieżki start -> cel (w grafie odwróconym poprzednik prowadzi do celu)
    n, d, used, names = start, 0.0, {}, []
    while pred[n]:
        nxt = pred[n][0]
        e = G[n][nxt]
        if isinstance(e["nm"], str) and (not names or names[-1] != e["nm"]):
            names.append(e["nm"])
        d += e["d"]
        used[e["cls"]] = used.get(e["cls"], 0) + e["d"]
        n = nxt
    share_s = used.get("motorway", 0) / d if d else 0
    if os.environ.get("DEBUG_ROUTE"):
        print("   trasa", key, {k: round(v / 1000, 1) for k, v in used.items()}, round(d / 1000, 1), "km", flush=True)
        print("     ", " > ".join(names), flush=True)
    return t / 60 + 2.0, d / 1000, share_s  # +2 min na start/parkowanie


print("  kalibracja: centrum -> lotnisko %.1f min" % (routes["lotnisko"][1][targets["centrum"]] / 60 + 2), flush=True)

# ----------------------------------------------------------------------------- pozostałe warstwy
# land_cover ma też 3 bardzo zgeneralizowane obiekty dla zoomów 0-7 (pokrywają cały region) - pomijamy je.
lc_detail = landcover.cartography.apply(lambda c: c is not None and (c.get("min_zoom") or 0) >= 8)
forest = landcover[(landcover.subtype == "forest") & lc_detail]
forest_tree = shapely.STRtree(forest.geometry.values)
lakes = water[(water.subtype.isin(["lake", "reservoir"])) & (water.geometry.area > 20000)]
farm = bld[bld["class"].isin(["farm_auxiliary", "sty", "cowshed", "barn", "stable", "farm", "poultry_house"])]
farm_big = farm[farm.geometry.area >= 1500]
sty = bld[(bld["class"] == "sty") & (bld.geometry.area >= 400)]
indu_bld = bld[bld["class"].isin(["industrial", "warehouse", "manufacture"]) & (bld.geometry.area >= 3000)]
indu = landuse[(landuse["class"] == "industrial") & (landuse.geometry.area >= 50000)]
# pomijamy drobne obiekty (PSZOK-i, małe żwirownie, strzelnice myśliwskie)
quarry = landuse[(landuse["class"] == "quarry") & (landuse.geometry.area >= 50000)]
landfill = landuse[(landuse["class"] == "landfill") & (landuse.geometry.area >= 30000)]
military = landuse[landuse["class"].isin(["military", "range", "danger_area"]) & (landuse.geometry.area >= 50000)]
protected = landuse[landuse["class"].isin(["protected_landscape_seascape", "nature_reserve", "environmental",
                                          "species_management_area"]) & landuse.nm.notna()]
cats = {
    "szkola": ["elementary_school"],
    "przedszkole": ["preschool"],
    "sklep": ["discount_store", "convenience_store", "food_and_beverage_store"],
    "apteka": ["pharmacy_and_drug_store"],
    "lekarz": ["primary_care_or_general_clinic", "health_care", "medical_service", "pediatric_clinic"],
}
pl = {k: place[place.basic_category.isin(v)] for k, v in cats.items()}

# ----------------------------------------------------------------------------- liczenie
print("Liczenie wskaźników...", flush=True)
rows = []
cx, cy = ll2xy(*CENTRUM)
for gm, w, a in groups:
    a = a.copy()
    mx, my = float(np.median(a.geometry.x)), float(np.median(a.geometry.y))
    mid = Point(mx, my)
    ll = gpd.GeoSeries([mid], crs=CRS).to_crs(4326).iloc[0]
    a_ll = a.geometry.to_crs(4326)
    P = np.c_[a_ll.x.values, a_ll.y.values]

    d_s = dist_to(a, ekspres); d_sb = dist_to(a, ekspres_bud); d_dk = dist_to(a, dk); d_dw = dist_to(a, dw)
    d_rail = dist_to(a, rail); d_pow = dist_to(a, power)
    corr, close, d_rwy, side, beyond = airport_metrics(a)

    g_el = sample(ground, P)
    lo = sample(low400, P)
    drop = g_el - lo
    dd, ii = rtree.query(np.c_[a.geometry.x.values, a.geometry.y.values])
    riv_lvl = rp.poziom.values[ii]
    rel = g_el - riv_lvl
    near_river = dd <= 3000
    flood_like = (dd <= 1500) & (rel <= 3.0)
    flood_chk = near_river & (rel <= 6.0)
    d_can = dist_to(a, kanaly)

    start = snap(mx, my)
    if os.environ.get("DEBUG_ROUTE"):
        print(" ", w, "start", node_xy[start], flush=True)
    t_c, km_c, s_c = route(start, "centrum")
    t_a, km_a, s_a = route(start, "lotnisko")

    buf = mid.buffer(1000)
    fidx = forest_tree.query(buf)
    # Overture land_cover ma nakładające się wersje generalizacji - liczymy pole sumy (union).
    forest_share = (shapely.union_all(shapely.intersection(forest.geometry.values[fidx], buf)).area / buf.area
                    if len(fidx) else 0)
    mid_g = gpd.GeoSeries([mid], crs=CRS)
    prot = protected[protected.intersects(mid)].nm.unique().tolist()

    def nearest(layer, label="nm"):
        if len(layer) == 0:
            return np.nan, ""
        dist = layer.distance(mid)
        i = dist.idxmin()
        return float(dist.min()), (layer.loc[i, label] if label in layer.columns else "")

    st_d, st_n = nearest(stations)
    lake_d, lake_n = nearest(lakes)
    row = dict(
        gmina=gm, miejscowosc=w, adresy=len(a), lat=round(ll.y, 5), lon=round(ll.x, 5),
        km_do_centrum_prosto=round(mid.distance(Point(cx, cy)) / 1000, 1),
        min_do_centrum=round(t_c, 0), km_do_centrum_droga=round(km_c, 1),
        min_do_lotniska=round(t_a, 0), km_do_lotniska_droga=round(km_a, 1),
        # hałas drogowy
        S_med_m=round(float(np.median(d_s))), S_proc_300m=round(100 * np.mean(d_s <= 300)),
        S_proc_600m=round(100 * np.mean(d_s <= 600)),
        S_budowa_med_m=round(float(np.median(d_sb))) if np.isfinite(np.median(d_sb)) else None,
        S_budowa_proc_600m=round(100 * np.mean(d_sb <= 600)),
        DK_med_m=round(float(np.median(d_dk))), DK_proc_150m=round(100 * np.mean(d_dk <= 150)),
        DW_med_m=round(float(np.median(d_dw))), DW_proc_100m=round(100 * np.mean(d_dw <= 100)),
        kolej_med_m=round(float(np.median(d_rail))), kolej_proc_300m=round(100 * np.mean(d_rail <= 300)),
        # lotnisko
        lotn_korytarz_proc=round(100 * np.mean(corr)), lotn_blisko_proc=round(100 * np.mean(close)),
        lotn_pas_km=round(float(np.median(d_rwy)) / 1000, 1),
        lotn_strona=pd.Series(side[corr]).mode().iloc[0] if corr.any() else "",
        # woda i teren
        wys_npm=round(float(np.median(g_el)), 1),
        rzeka=pd.Series(rp.rzeka.values[ii][near_river]).mode().iloc[0] if near_river.any() else "",
        rzeka_km=round(float(np.median(dd)) / 1000, 1),
        wys_nad_rzeka_med=round(float(np.median(rel[near_river])), 1) if near_river.any() else None,
        nisko_nad_rzeka_3m_proc=round(100 * np.mean(flood_like)),
        nisko_nad_rzeka_6m_proc=round(100 * np.mean(flood_chk)),
        krawedz_doliny_proc=round(100 * np.mean(drop >= 25)),
        kanal_med_m=round(float(np.median(d_can))),
        # uciążliwości
        linia_WN_proc_100m=round(100 * np.mean(d_pow <= 100)), linia_WN_med_m=round(float(np.median(d_pow))),
        wiatraki_2km=int((wind.distance(mid) <= 2000).sum()),
        duze_bud_gosp_1km=int((farm_big.distance(mid) <= 1000).sum()),
        chlewnie_1500m=int((sty.distance(mid) <= 1500).sum()),
        przemysl_bud_1km=int((indu_bld.distance(mid) <= 1000).sum()),
        przemysl_teren_km=round(nearest(indu)[0] / 1000, 1),
        kopalnia_km=round(nearest(quarry)[0] / 1000, 1),
        wysypisko_km=round(nearest(landfill)[0] / 1000, 1),
        wojsko_km=round(nearest(military)[0] / 1000, 1),
        # otoczenie
        las_proc_1km=round(100 * forest_share),
        jezioro_km=round(lake_d / 1000, 1), jezioro=lake_n or "",
        stacja_km=round(st_d / 1000, 1), stacja=st_n or "",
        ochrona_przyrody="; ".join(prot),
    )
    for k, layer in pl.items():
        row[f"{k}_km"] = round(nearest(layer)[0] / 1000, 1)
    rows.append(row)

df = pd.DataFrame(rows)
df.to_csv(os.path.join(OUT, "metryki_miejscowosci.csv"), index=False)
print(df[["miejscowosc", "adresy", "min_do_centrum", "min_do_lotniska", "S_med_m", "kolej_med_m",
          "lotn_korytarz_proc", "wys_nad_rzeka_med", "nisko_nad_rzeka_3m_proc", "krawedz_doliny_proc"]]
      .to_string(), flush=True)

# ----------------------------------------------------------------------------- warstwy do mapy
# (styl wg simplestyle-spec, który rozumie podgląd GeoJSON na GitHubie)
from shapely.geometry import Polygon


def rect(p0, direction, length, half_w):
    p1 = p0 + direction * length
    return Polygon([p0 + nvec * half_w, p1 + nvec * half_w, p1 - nvec * half_w, p0 - nvec * half_w])


feats = [
    dict(warstwa="Lotnisko BZG: pas startowy", geometry=runway, stroke="#000000", **{"stroke-width": 4}),
]
for end, d, strona in ((A, -u, "zachód"), (B, u, "wschód")):
    feats.append(dict(warstwa=f"Lotnisko: korytarz podejść/odlotów do 12 km ({strona})",
                      geometry=rect(end, d, 12000, 1500), fill="#ff8800", **{"fill-opacity": 0.15},
                      stroke="#ff8800", **{"stroke-width": 1}))
    feats.append(dict(warstwa=f"Lotnisko: strefa niskich przelotów do 5 km ({strona})",
                      geometry=rect(end, d, 5000, 1000), fill="#ff0000", **{"fill-opacity": 0.2},
                      stroke="#ff0000", **{"stroke-width": 1}))
for layer, name, color, width in ((ekspres, "Droga ekspresowa", "#d00000", 3),
                                  (ekspres_bud, "Droga ekspresowa w budowie", "#ff00ff", 3),
                                  (power, "Linia wysokiego napięcia", "#555555", 1)):
    geom = shapely.line_merge(layer.geometry.union_all()).simplify(15)
    feats.append(dict(warstwa=name, geometry=geom, stroke=color, **{"stroke-width": width}))
feats.append(dict(warstwa="Turbina wiatrowa", geometry=wind.geometry.union_all(),
                  **{"marker-color": "#3366ff", "marker-size": "small", "marker-symbol": "w"}))
warstwy = gpd.GeoDataFrame(feats, geometry="geometry", crs=CRS).to_crs(4326)
warstwy["geometry"] = warstwy.geometry.set_precision(1e-5)
warstwy.to_file(os.path.join(OUT, "warstwy.geojson"), driver="GeoJSON")
print("OK", flush=True)

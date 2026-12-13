"""Pobiera wycinek danych Overture Maps (pochodne OpenStreetMap i in.) dla okolic Bydgoszczy.

Dane są czytane anonimowo z publicznego bucketu S3 (s3://overturemaps-us-west-2),
z filtrem po bbox, i zapisywane lokalnie jako GeoParquet w katalogu podanym w argumencie.

Użycie: python3 01_pobierz_overture.py <katalog_wyjściowy> [typ ...]
"""
import sys, time, os
import pyarrow.fs as fs
import pyarrow.dataset as ds
import pyarrow.compute as pc
import pyarrow.parquet as pq

RELEASE = "2026-11-18.0"
BBOX = (17.50, 52.85, 18.50, 53.40)  # lon_min, lat_min, lon_max, lat_max

TYPES = {
    "segment": "transportation",
    "connector": "transportation",
    "division": "divisions",
    "division_area": "divisions",
    "infrastructure": "base",
    "land_use": "base",
    "water": "base",
    "land_cover": "base",
    "place": "places",
    "address": "addresses",
    "building": "buildings",
}

# Dla budynków bierzemy tylko obiekty rolnicze/gospodarcze (proxy dla dużych ferm i zakładów).
EXTRA_FILTERS = {
    "building": pc.field("class").isin([
        "farm_auxiliary", "cowshed", "sty", "barn", "stable", "poultry_house",
        "farm", "agricultural", "greenhouse", "industrial", "warehouse", "manufacture",
    ]),
}

def s3fs():
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    kw = dict(anonymous=True, region="us-west-2")
    if proxy:
        host, port = proxy.split("://", 1)[1].rsplit(":", 1)
        kw["proxy_options"] = {"scheme": "http", "host": host, "port": int(port)}
    return fs.S3FileSystem(**kw)

def fetch(typ, out_dir):
    theme = TYPES[typ]
    path = f"overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/"
    dataset = ds.dataset(path, filesystem=s3fs(), format="parquet")
    xmin, ymin, xmax, ymax = BBOX
    flt = ((pc.field("bbox", "xmin") < xmax) & (pc.field("bbox", "xmax") > xmin) &
           (pc.field("bbox", "ymin") < ymax) & (pc.field("bbox", "ymax") > ymin))
    if typ in EXTRA_FILTERS:
        flt = flt & EXTRA_FILTERS[typ]
    t = time.time()
    table = dataset.to_table(filter=flt, batch_readahead=4, fragment_readahead=8)
    out = os.path.join(out_dir, f"{typ}.parquet")
    pq.write_table(table, out)
    print(f"{typ}: {table.num_rows} wierszy, {time.time()-t:.0f}s -> {out}", flush=True)

if __name__ == "__main__":
    out_dir = sys.argv[1]
    os.makedirs(out_dir, exist_ok=True)
    for typ in (sys.argv[2:] or TYPES):
        fetch(typ, out_dir)

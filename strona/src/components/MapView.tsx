import L from 'leaflet'
import { useEffect, useRef } from 'react'
import type { Feature, FeatureCollection } from 'geojson'
import { BUDGET_STYLES, SCORE_LEGEND, scoreColor, UNRANKED_COLOR } from '../lib/colors'
import { matchesBudget } from '../lib/places'
import { popupHtml } from '../lib/popup'
import type { BudgetFilter, Params, Place, Selection } from '../types'

const BYDGOSZCZ: L.LatLngTuple = [53.123, 18.008]

/** Context layers keep the simplestyle colours they have for the GitHub map. */
function layerStyle(feature?: Feature): L.CircleMarkerOptions {
  const properties = feature?.properties ?? {}

  // Wind turbines: small dots (GeoJSON applies `style` to point markers too).
  if (feature?.geometry.type.endsWith('Point')) {
    return { radius: 3, color: '#1e3a8a', weight: 1, fillColor: properties['marker-color'] ?? '#3366ff', fillOpacity: 1 }
  }

  return {
    color: properties.stroke ?? '#334155',
    weight: properties['stroke-width'] ?? 2,
    opacity: 0.85,
    fillColor: properties.fill ?? undefined,
    fillOpacity: properties['fill-opacity'] ?? 0,
    dashArray: String(properties.warstwa ?? '').includes('w budowie') ? '6 5' : undefined,
  }
}

interface MapViewProps {
  places: Place[]
  layers: FeatureCollection
  favourites: string[]
  budgetFilter: BudgetFilter
  selection: Selection | null
  onSelect: (key: string) => void
}

export function MapView({ places, layers, favourites, budgetFilter, selection, onSelect }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.CircleMarker>())
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  // The map, its tiles and the context layers (roads, power lines, airport): once the data is in.
  useEffect(() => {
    const element = container.current

    if (!element) {
      return
    }

    const map = L.map(element, { center: BYDGOSZCZ, zoom: 10, scrollWheelZoom: false })
    const overlays: Record<string, L.Layer> = {}

    if (places.length > 0) {
      map.fitBounds(L.latLngBounds(places.map((place) => [place.lat, place.lon])), { padding: [24, 24] })
    }

    map.createPane('places').style.zIndex = '450'
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)

    for (const feature of layers.features) {
      const name = String(feature.properties?.warstwa ?? 'Warstwa')
      const layer = L.geoJSON(feature, {
        style: layerStyle,
        pointToLayer: (_point, latlng) => L.circleMarker(latlng),
      }).bindTooltip(name, { sticky: true })

      layer.addTo(map)
      overlays[name] = layer
    }

    L.control.layers(undefined, overlays, { collapsed: true }).addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [layers, places])

  // Places: fill = overall score, outline = price against the budget. Redrawn when the filter changes.
  useEffect(() => {
    const map = mapRef.current

    if (!map) {
      return
    }

    const rankedTotal = places.filter((place) => place.ranked).length
    const group = L.layerGroup().addTo(map)
    const placed = new Map<string, L.CircleMarker>()

    for (const place of places) {
      if (!matchesBudget(place, budgetFilter)) {
        continue
      }

      const favourite = favourites.includes(place.name)
      const outline = BUDGET_STYLES[place.budget]
      const marker = L.circleMarker([place.lat, place.lon], {
        pane: 'places',
        radius: favourite ? 10 : place.ranked ? 7 : 5,
        fillColor: place.ranked ? scoreColor(place.score) : UNRANKED_COLOR,
        fillOpacity: 0.95,
        color: outline.stroke,
        weight: outline.weight,
        dashArray: outline.dash,
      })

      marker.bindPopup(popupHtml(place, favourite, rankedTotal), { maxWidth: 280 })
      marker.on('click', () => onSelectRef.current(place.key))

      if (favourite) {
        marker.bindTooltip(place.name, { permanent: true, direction: 'top', offset: [0, -10], className: 'favourite-label' })
      }

      marker.addTo(group)
      placed.set(place.key, marker)
    }

    markers.current = placed

    return () => {
      group.remove()
    }
  }, [places, favourites, budgetFilter])

  // A place picked in the ranking or the summary: centre the map on it and open its popup.
  useEffect(() => {
    const map = mapRef.current
    const marker = selection?.from === 'list' ? markers.current.get(selection.key) : undefined

    if (!map || !marker) {
      return
    }

    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 12), { animate: false })
    marker.openPopup()
  }, [selection])

  return (
    <div
      ref={container}
      data-testid="map"
      role="region"
      aria-label="Mapa miejscowości"
      className="h-[62svh] min-h-[360px] w-full rounded-xl border border-slate-200 bg-slate-100 sm:h-[70vh] sm:min-h-[420px]"
    />
  )
}

function Swatch({ fill, outline, dashed, size = 14 }: { fill: string, outline: string, dashed?: boolean, size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: fill, border: `2px ${dashed ? 'dashed' : 'solid'} ${outline}` }}
    />
  )
}

export function MapLegend({ params }: { params: Params }) {
  return (
    <div className="mt-3 space-y-2 text-sm text-slate-600">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-medium text-slate-700">Ocena łączna:</span>
        {SCORE_LEGEND.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <Swatch fill={item.color} outline="#ffffff" />
            {item.label}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-medium text-slate-700">Obwódka:</span>
        <span className="inline-flex items-center gap-1.5">
          <Swatch fill="#ffffff" outline={BUDGET_STYLES['mieści się'].stroke} />
          w budżecie (do {params.miesci_sie_do_zl_m2} zł/m²)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Swatch fill="#ffffff" outline={BUDGET_STYLES['na granicy'].stroke} dashed />
          na granicy (do {params.na_granicy_do_zl_m2} zł/m²)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Swatch fill="#ffffff" outline="#cbd5e1" />
          ponad budżet
        </span>
      </div>
      <p>
        Duże kropki z podpisem to Twoi faworyci. Drogi ekspresowe, linie wysokiego napięcia, wiatraki i korytarze
        lotniska włączysz i wyłączysz w prawym górnym rogu mapy.
      </p>
    </div>
  )
}

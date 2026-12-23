import type { FeatureCollection, Position } from 'geojson'

/** The Old Market Square: the centre of the schematic map and of the commute times. */
export const CENTRE = { lat: 53.123, lon: 18.008 }

/** What the start page map shows, in km from the centre (x to the east, y to the south, as in SVG). */
export const VIEW = { x: -30, y: -26, width: 54, height: 52 }

const KM_PER_DEGREE = 111.32

export interface Point {
  x: number
  y: number
}

/** Kilometres from the centre; flat-earth approximation, good enough within 30 km. */
export function project(lat: number, lon: number): Point {
  return {
    x: (lon - CENTRE.lon) * KM_PER_DEGREE * Math.cos((CENTRE.lat * Math.PI) / 180),
    y: (CENTRE.lat - lat) * KM_PER_DEGREE,
  }
}

/** The position inside VIEW, in per cent, for HTML labels laid over the SVG. */
export function toPercent(point: Point): { left: string, top: string } {
  return {
    left: `${((point.x - VIEW.x) / VIEW.width) * 100}%`,
    top: `${((point.y - VIEW.y) / VIEW.height) * 100}%`,
  }
}

function linePath(line: Position[]): string {
  return line
    .map(([lon, lat], index) => {
      const { x, y } = project(lat, lon)

      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join('')
}

/** An SVG path of all lines and polygons whose `warstwa` matches (dane/warstwy.geojson). */
export function layerPath(layers: FeatureCollection, matches: (name: string) => boolean): string {
  return layers.features
    .filter((feature) => matches(String(feature.properties?.warstwa ?? '')))
    .map(({ geometry }) => {
      switch (geometry.type) {
        case 'LineString':
          return linePath(geometry.coordinates)
        case 'MultiLineString':
          return geometry.coordinates.map(linePath).join('')
        case 'Polygon':
          return geometry.coordinates.map((ring) => `${linePath(ring)}Z`).join('')
        default:
          return ''
      }
    })
    .join('')
}

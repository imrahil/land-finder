import type { FeatureCollection } from 'geojson'
import { describe, expect, it } from 'vitest'
import { CENTRE, layerPath, project, toPercent, VIEW } from './schematic'

const layers: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { warstwa: 'Droga ekspresowa' },
      geometry: { type: 'MultiLineString', coordinates: [[[CENTRE.lon, CENTRE.lat], [CENTRE.lon, CENTRE.lat - 0.1]]] },
    },
    {
      type: 'Feature',
      properties: { warstwa: 'Turbina wiatrowa' },
      geometry: { type: 'MultiPoint', coordinates: [[18, 53]] },
    },
  ],
}

describe('project', () => {
  it('liczy kilometry od centrum: wschód w prawo, północ w górę', () => {
    expect(project(CENTRE.lat, CENTRE.lon)).toEqual({ x: 0, y: 0 })
    expect(project(CENTRE.lat + 0.1, CENTRE.lon).y).toBeCloseTo(-11.13, 1)
    expect(project(CENTRE.lat, CENTRE.lon + 0.1).x).toBeCloseTo(6.68, 1)
  })
})

describe('toPercent', () => {
  it('podaje położenie w kadrze mapy', () => {
    expect(toPercent({ x: VIEW.x, y: VIEW.y + VIEW.height })).toEqual({ left: '0%', top: '100%' })
  })
})

describe('layerPath', () => {
  it('rysuje tylko pasujące linie, a punkty pomija', () => {
    expect(layerPath(layers, (name) => name === 'Droga ekspresowa')).toBe('M0.00 0.00L0.00 11.13')
    expect(layerPath(layers, () => true)).toBe('M0.00 0.00L0.00 11.13')
  })
})

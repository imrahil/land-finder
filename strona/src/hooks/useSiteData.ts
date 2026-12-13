import { useEffect, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import { parseCsvRecords } from '../lib/csv'
import { toPlace } from '../lib/places'
import type { DataFile, Params, SiteData } from '../types'

export type SiteDataState =
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', data: SiteData }

async function fetchText(path: string): Promise<string> {
  const response = await fetch(path)

  if (!response.ok) {
    throw new Error(`${path}: HTTP ${response.status}`)
  }

  return response.text()
}

/** The report and data files that scripts/kopiuj-dane.mjs copies next to the site. */
export async function loadSiteData(): Promise<SiteData> {
  const [ranking, params, layers, report, files] = await Promise.all([
    fetchText('./dane/ranking.csv'),
    fetchText('./dane/parametry.json'),
    fetchText('./dane/warstwy.geojson'),
    fetchText('./RAPORT.md'),
    fetchText('./dane/pliki.json'),
  ])

  return {
    places: parseCsvRecords(ranking).map(toPlace),
    params: JSON.parse(params) as Params,
    layers: JSON.parse(layers) as FeatureCollection,
    report,
    files: JSON.parse(files) as DataFile[],
  }
}

export function useSiteData(): SiteDataState {
  const [state, setState] = useState<SiteDataState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    loadSiteData()
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'ready', data })
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}

import { useEffect, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import { parseCsvRecords } from '../lib/csv'
import { parseOffers } from '../lib/offers'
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

/** '' when the file isn't there (the site works without hand-picked offers). */
async function fetchOptionalText(path: string): Promise<string> {
  const response = await fetch(path)

  if (response.status === 404) {
    return ''
  }

  if (!response.ok) {
    throw new Error(`${path}: HTTP ${response.status}`)
  }

  return response.text()
}

/** The report and data files that scripts/kopiuj-dane.mjs copies next to the site. */
export async function loadSiteData(): Promise<SiteData> {
  const [ranking, paramsJson, layers, report, files, offers] = await Promise.all([
    fetchText('./dane/ranking.csv'),
    fetchText('./dane/parametry.json'),
    fetchText('./dane/warstwy.geojson'),
    fetchText('./RAPORT.md'),
    fetchText('./dane/pliki.json'),
    fetchOptionalText('./dane/oferty.csv'),
  ])
  const places = parseCsvRecords(ranking).map(toPlace)
  const params = JSON.parse(paramsJson) as Params

  return {
    places,
    params,
    layers: JSON.parse(layers) as FeatureCollection,
    report,
    files: JSON.parse(files) as DataFile[],
    offers: parseOffers(offers, params, places),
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

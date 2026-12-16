/** Subpages of the site, addressed by hash so GitHub Pages needs no rewrites. */
export type Page = 'podsumowanie' | 'mapa' | 'ranking' | 'oferty' | 'raport' | 'dane'

export interface Route {
  page: Page
  /** A report heading to scroll to, on the report subpage. */
  anchor: string | null
}

export const PAGES: { id: Page, label: string, shortLabel: string }[] = [
  { id: 'podsumowanie', label: 'Podsumowanie', shortLabel: 'Start' },
  { id: 'mapa', label: 'Mapa', shortLabel: 'Mapa' },
  { id: 'ranking', label: 'Ranking', shortLabel: 'Ranking' },
  { id: 'oferty', label: 'Oferty', shortLabel: 'Oferty' },
  { id: 'raport', label: 'Raport', shortLabel: 'Raport' },
  { id: 'dane', label: 'Dane', shortLabel: 'Dane' },
]

const PAGE_IDS = new Set<string>(PAGES.map((page) => page.id))

/** The hash for a subpage: `#/` for the summary, `#/oferty`, `#/raport/<nagłówek>`. */
export function routeHref(page: Page, anchor?: string): string {
  if (page === 'podsumowanie') {
    return '#/'
  }

  return anchor ? `#/${page}/${anchor}` : `#/${page}`
}

/**
 * Reads the current hash. Old one-page links keep working: `#ranking` opens the ranking
 * subpage, and any other `#<nagłówek>` opens that heading of the report.
 */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/$/, '')

  if (path === '') {
    return { page: 'podsumowanie', anchor: null }
  }

  const [first, second] = path.split('/')

  if (PAGE_IDS.has(first)) {
    return { page: first as Page, anchor: first === 'raport' && second ? second : null }
  }

  return { page: 'raport', anchor: first }
}

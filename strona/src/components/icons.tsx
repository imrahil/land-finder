import type { Page } from '../lib/routes'

const PATHS: Record<Page, string> = {
  podsumowanie: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z',
  mapa: 'M12 21c4.5-5 6.5-8.4 6.5-11.200a6.5 6.5 0 0 0-13 0C5.5 12.6 7.5 16 12 21zM12 12.200a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.800z',
  ranking: 'M4 20v-7h4.500v7M9.75 20V5h4.500v15M15.5 20v-10H20v10',
  oferty: 'M4 4h7.500L20 12.5 12.5 20 4 11.500zM8.2 8.200h.01',
  raport: 'M6 3.500h8.500L18.5 7.500v13H6zM9 11h6.500M9 14.500h6.500M9 7.500h2.5',
  dane: 'M12 4v11m-4.5-4.500L12 15l4.5-4.500M4.5 19.500h15',
}

/** Line icon of a subpage, in the current text colour. */
export function PageIcon({ page, className = 'size-6' }: { page: Page, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[page]} />
    </svg>
  )
}

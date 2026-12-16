import { describe, expect, it } from 'vitest'
import { parseRoute, routeHref } from './routes'

describe('routeHref', () => {
  it('builds hash addresses for subpages and report headings', () => {
    expect(routeHref('podsumowanie')).toBe('#/')
    expect(routeHref('oferty')).toBe('#/oferty')
    expect(routeHref('raport', 'zrodla')).toBe('#/raport/zrodla')
  })
})

describe('parseRoute', () => {
  it('reads subpage addresses', () => {
    expect(parseRoute('')).toEqual({ page: 'podsumowanie', anchor: null })
    expect(parseRoute('#/')).toEqual({ page: 'podsumowanie', anchor: null })
    expect(parseRoute('#/mapa')).toEqual({ page: 'mapa', anchor: null })
    expect(parseRoute('#/raport/strzelce-gorne-kontra-smerzyn')).toEqual({
      page: 'raport',
      anchor: 'strzelce-gorne-kontra-smerzyn',
    })
  })

  it('keeps old one-page links working', () => {
    expect(parseRoute('#ranking')).toEqual({ page: 'ranking', anchor: null })
    expect(parseRoute('#oferty')).toEqual({ page: 'oferty', anchor: null })
    expect(parseRoute('#zrodla')).toEqual({ page: 'raport', anchor: 'zrodla' })
  })
})

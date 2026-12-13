import { describe, expect, it } from 'vitest'
import { budgetStatus, latestCheck, parseOffers, sortOffers, toOffer } from './offers'
import { placeKey } from './places'
import type { Offer, Params, Place } from '../types'

const params: Params = {
  stan_na: 'grudzień 2026',
  budzet_zl_m2: 100,
  miesci_sie_do_zl_m2: 110,
  na_granicy_do_zl_m2: 130,
  wagi: {},
  ulubione: ['Strzelce Górne', 'Smerzyn'],
  min_adresow: 30,
}

function place(name: string, gmina: string, rank: number): Place {
  return { key: placeKey(gmina, name), name, gmina, rank } as Place
}

const dziemionna = place('Dziemionna', 'Nowa Wieś Wielka', 2)
const smerzyn = place('Smerzyn', 'Łabiszyn', 14)
const places = new Map([dziemionna, smerzyn].map((p) => [p.key, p]))

function row(overrides: Record<string, string>): Record<string, string> {
  return {
    sprawdzono: '2026-12-13',
    gmina: 'Nowa Wieś Wielka',
    miejscowosc: 'Dziemionna',
    powierzchnia_m2: '843',
    cena_zl: '75000',
    podstawa_zabudowy: 'MPZP',
    media: 'woda, prąd, kanalizacja',
    sprzedajacy: 'biuro',
    biuro: 'Nieruchomości Apartament',
    biuro_profil: 'https://www.otodom.pl/pl/firmy/biura-nieruchomosci/nieruchomosci-apartament-ID311311',
    portal: 'otodom.pl',
    url: 'https://otodom.pl/pl/oferta/dziemionna-843m2-dzialka-z-planem-mpzp-ID4tGZR',
    uwagi: '',
    zrodlo: 'portal',
    ...overrides,
  }
}

describe('budgetStatus', () => {
  it('uses the thresholds from parametry.json', () => {
    expect(budgetStatus(89, params)).toBe('mieści się')
    expect(budgetStatus(110, params)).toBe('mieści się')
    expect(budgetStatus(111, params)).toBe('na granicy')
    expect(budgetStatus(130, params)).toBe('na granicy')
    expect(budgetStatus(131, params)).toBe('ponad budżet')
  })
})

describe('toOffer', () => {
  it('prices the offer per m² and links it to its village', () => {
    const offer = toOffer(row({}), params, places)

    expect(offer.pricePerM2).toBe(89)
    expect(offer.budget).toBe('mieści się')
    expect(offer.budgetDiffPct).toBe(-11)
    expect(offer.place).toBe(dziemionna)
    expect(offer.planning).toBe('MPZP')
    expect(offer.source).toBe('portal')
  })

  it('labels the budget by the rounded price that the site shows', () => {
    const offer = toOffer(row({ powierzchnia_m2: '730', cena_zl: '81000' }), params, places)

    expect(offer.pricePerM2).toBe(111)
    expect(offer.budget).toBe('na granicy')
  })

  it('keeps an offer from a village outside the ranking, without a place', () => {
    expect(toOffer(row({ miejscowosc: 'Atlantyda' }), params, places).place).toBeNull()
  })

  it('refuses a missing or zero area or price', () => {
    expect(() => toOffer(row({ powierzchnia_m2: '' }), params, places)).toThrow(/powierzchnia/)
    expect(() => toOffer(row({ cena_zl: '0' }), params, places)).toThrow(/cena/)
  })
})

describe('parseOffers and sortOffers', () => {
  const csv = [
    'sprawdzono,gmina,miejscowosc,powierzchnia_m2,cena_zl,podstawa_zabudowy,media,sprzedajacy,biuro,biuro_profil,portal,url,uwagi',
    '2026-12-13,Łabiszyn,Smerzyn,1040,130000,WZ,brak informacji,nie ustalono,,,otodom.pl,https://example.com/a,"w lesie, 500 m od jeziora"',
    '2026-12-12,Łabiszyn,Smerzyn,3000,255000,brak informacji,brak informacji,biuro,Czas Nieruchomości,,otodom.pl,https://example.com/b,',
    '2026-12-13,Nowa Wieś Wielka,Dziemionna,1440,130000,WZ,brak informacji,nie ustalono,,,domiporta.pl,https://example.com/c,',
    '2026-12-11,Nowa Wieś Wielka,Dziemionna,843,75000,MPZP,brak informacji,biuro,Apartament,,otodom.pl,https://example.com/d,',
  ].join('\n')
  const offers = parseOffers(csv, params, [dziemionna, smerzyn])

  it('reads every row, quoted notes included', () => {
    expect(offers).toHaveLength(4)
    expect(offers[0].notes).toBe('w lesie, 500 m od jeziora')
  })

  it('puts offers in budget first, then better villages, then the cheapest per m²', () => {
    expect(sortOffers(offers).map((o: Offer) => o.url)).toEqual([
      'https://example.com/d', // Dziemionna (2.), 89 zł/m²
      'https://example.com/c', // Dziemionna (2.), 90 zł/m²
      'https://example.com/b', // Smerzyn (14.), 85 zł/m²
      'https://example.com/a', // Smerzyn, 125 zł/m²: na granicy
    ])
  })

  it('finds the newest check date', () => {
    expect(latestCheck(offers)).toBe('2026-12-13')
    expect(latestCheck([])).toBeNull()
  })

  it('returns no offers for an empty or missing file', () => {
    expect(parseOffers('', params, [])).toEqual([])
  })
})

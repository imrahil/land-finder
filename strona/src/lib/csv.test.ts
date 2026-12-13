import { describe, expect, it } from 'vitest'
import { parseCsv, parseCsvRecords } from './csv'

describe('parseCsv', () => {
  it('splits plain fields and lines', () => {
    expect(parseCsv('a,b\n1,2\n')).toEqual([['a', 'b'], ['1', '2']])
  })

  it('keeps commas, doubled quotes and line breaks inside quoted fields', () => {
    expect(parseCsv('x,"Chlewnie 1,2-1,5 km","a ""b""","line\nbreak"\n')).toEqual([
      ['x', 'Chlewnie 1,2-1,5 km', 'a "b"', 'line\nbreak'],
    ])
  })

  it('handles CRLF, empty fields and a missing final newline', () => {
    expect(parseCsv('a,,c\r\n1,2,')).toEqual([['a', '', 'c'], ['1', '2', '']])
  })
})

describe('parseCsvRecords', () => {
  it('keys rows by the header and fills short rows with empty strings', () => {
    expect(parseCsvRecords('gmina,miejscowosc,cena\nŁabiszyn,Smerzyn,105\nDobrcz,Strzelce Górne\n')).toEqual([
      { gmina: 'Łabiszyn', miejscowosc: 'Smerzyn', cena: '105' },
      { gmina: 'Dobrcz', miejscowosc: 'Strzelce Górne', cena: '' },
    ])
  })

  it('returns nothing for an empty file', () => {
    expect(parseCsvRecords('')).toEqual([])
  })
})

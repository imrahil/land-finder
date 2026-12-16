import { describe, expect, it } from 'vitest'
import { escapeHtml, extractSection, renderMarkdown, REPO_URL, rewriteHref, slugify, withoutTitle } from './report'

describe('slugify', () => {
  it('makes ASCII ids from Polish headings', () => {
    expect(slugify('Strzelce Górne kontra Smerzyn')).toBe('strzelce-gorne-kontra-smerzyn')
    expect(slugify('5.9. Pełny koszt działki')).toBe('59-pelny-koszt-dzialki')
    expect(slugify('Co kupisz za ok. 100 zł/m²')).toBe('co-kupisz-za-ok-100-zl-m')
    expect(slugify('Źródła')).toBe('zrodla')
    expect(slugify('Rzeczy, o których możesz nie wiedzieć')).toBe('rzeczy-o-ktorych-mozesz-nie-wiedziec')
  })
})

describe('rewriteHref', () => {
  it('leaves web links alone and opens them in a new tab', () => {
    expect(rewriteHref('https://adresowo.pl/dzialki/smerzyn/')).toEqual({ href: 'https://adresowo.pl/dzialki/smerzyn/', external: true })
  })

  it('serves data files from the site and sends other repository files to GitHub', () => {
    expect(rewriteHref('dane/ranking.csv')).toEqual({ href: './dane/ranking.csv', external: false })
    expect(rewriteHref('dane/README.md')).toEqual({ href: './dane/README.md', external: false })
    expect(rewriteHref('skrypty/03_ocena.py')).toEqual({ href: `${REPO_URL}/blob/main/skrypty/03_ocena.py`, external: true })
    expect(rewriteHref('CLAUDE.md')).toEqual({ href: `${REPO_URL}/blob/main/CLAUDE.md`, external: true })
    expect(rewriteHref('dane/')).toEqual({ href: `${REPO_URL}/tree/main/dane/`, external: true })
  })

  it('turns links to report sections into report subpage addresses', () => {
    expect(rewriteHref('RAPORT.md#źródła')).toEqual({ href: '#/raport/zrodla', external: false })
    expect(rewriteHref('RAPORT.md')).toEqual({ href: '#/raport', external: false })
    expect(rewriteHref('#Źródła')).toEqual({ href: '#/raport/zrodla', external: false })
  })
})

describe('renderMarkdown', () => {
  const markdown = [
    '## Ranking',
    '',
    'Pełna tabela: [`dane/ranking.csv`](dane/ranking.csv), skrypt: [ocena](skrypty/03_ocena.py).',
    '',
    '| Gmina | Cena |',
    '|---|---:|',
    '| Łabiszyn | 85 |',
    '',
    '### Gminy w pigułce',
    '',
    '#### Szczegół',
    '',
    '## Ranking',
  ].join('\n')

  it('gives headings unique ids and lists levels 2 and 3 in the table of contents', () => {
    const { html, toc } = renderMarkdown(markdown)

    expect(toc).toEqual([
      { id: 'ranking', text: 'Ranking', level: 2 },
      { id: 'gminy-w-pigulce', text: 'Gminy w pigułce', level: 3 },
      { id: 'ranking-1', text: 'Ranking', level: 2 },
    ])
    expect(html).toContain('<h4 id="szczegol">Szczegół</h4>')
  })

  it('rewrites links and wraps tables for scrolling', () => {
    const { html } = renderMarkdown(markdown)

    expect(html).toContain('<a href="./dane/ranking.csv"><code>dane/ranking.csv</code></a>')
    expect(html).toContain(`<a href="${REPO_URL}/blob/main/skrypty/03_ocena.py" target="_blank" rel="noopener noreferrer">ocena</a>`)
    expect(html).toContain('<div class="table-wrap"><table>')
    expect(html).toContain('</table></div>')
  })

  it('can skip the table of contents', () => {
    expect(renderMarkdown('## A\n\n### B', []).toc).toEqual([])
  })
})

describe('sections', () => {
  const report = '# Tytuł\n\n*Stan na grudzień 2026.*\n\n## W skrócie\n\n1. Pierwsze\n2. Drugie\n\n### Szczegóły\n\ntekst\n\n## Jak to policzyłem\n\nmetoda\n'

  it('extracts one section with its subsections, up to the next section', () => {
    expect(extractSection(report, 'W skrócie')).toBe('1. Pierwsze\n2. Drugie\n\n### Szczegóły\n\ntekst')
    expect(extractSection(report, 'Jak to policzyłem')).toBe('metoda')
    expect(extractSection(report, 'Nie ma')).toBe('')
  })

  it('drops the title line', () => {
    expect(withoutTitle(report).startsWith('*Stan na grudzień 2026.*')).toBe(true)
  })
})

describe('escapeHtml', () => {
  it('escapes markup characters', () => {
    expect(escapeHtml('<a href="x">Tom & Jerry\'s</a>')).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;')
  })
})

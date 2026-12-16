import { Marked } from 'marked'
import type { TocEntry } from '../types'

/** Files the report links to that the site doesn't copy (scripts, CLAUDE.md) open on GitHub. */
export const REPO_URL = 'https://github.com/imrahil/land-finder'

const POLISH_LETTERS: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' }

/** A URL fragment for a heading: "5.9. Pełny koszt działki" -> "59-pelny-koszt-dzialki". */
export function slugify(text: string): string {
  return text
    .toLocaleLowerCase('pl')
    .replace(/[ąćęłńóśźż]/g, (c) => POLISH_LETTERS[c] ?? c)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c)
}

/** Undoes the entity escaping marked applies to heading text. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/**
 * Where a link from RAPORT.md points on the site: report anchors open the report subpage
 * at that heading, files from dane/ are copied next to it, and everything else in the
 * repository opens on GitHub.
 */
export function rewriteHref(href: string): { href: string, external: boolean } {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return { href, external: true }
  }

  if (href.startsWith('#')) {
    return { href: `#/raport/${slugify(decodeURIComponent(href.slice(1)))}`, external: false }
  }

  const path = href.replace(/^\.\//, '')
  const [file, anchor] = path.split('#')

  if (file === 'RAPORT.md') {
    return { href: anchor ? `#/raport/${slugify(decodeURIComponent(anchor))}` : '#/raport', external: false }
  }

  if (file.startsWith('dane/') && !file.endsWith('/')) {
    return { href: `./${path}`, external: false }
  }

  return { href: `${REPO_URL}/${file.endsWith('/') ? 'tree' : 'blob'}/main/${path}`, external: true }
}

export interface RenderedMarkdown {
  html: string
  toc: TocEntry[]
}

/**
 * Markdown to HTML: headings get ids (and the ones at `tocLevels` a table-of-contents entry),
 * links are rewritten for the site, and tables are wrapped so they scroll sideways on phones.
 * The markdown is the repository's own report, so the HTML isn't sanitised.
 */
export function renderMarkdown(markdown: string, tocLevels: number[] = [2, 3]): RenderedMarkdown {
  const toc: TocEntry[] = []
  const used = new Map<string, number>()
  const marked = new Marked({ gfm: true })

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens)
        const text = decodeEntities(this.parser.parseInline(tokens, this.parser.textRenderer))
        const base = slugify(text) || 'sekcja'
        const count = used.get(base) ?? 0
        const id = count === 0 ? base : `${base}-${count}`

        used.set(base, count + 1)

        if (tocLevels.includes(depth)) {
          toc.push({ id, text, level: depth })
        }

        return `<h${depth} id="${id}">${html}</h${depth}>\n`
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens)
        const target = rewriteHref(href)
        const titleAttribute = title ? ` title="${escapeHtml(title)}"` : ''
        const external = target.external ? ' target="_blank" rel="noopener noreferrer"' : ''

        return `<a href="${escapeHtml(target.href)}"${titleAttribute}${external}>${text}</a>`
      },
    },
  })

  const html = (marked.parse(markdown) as string)
    .replaceAll('<table>', '<div class="table-wrap"><table>')
    .replaceAll('</table>', '</table></div>')

  return { html, toc }
}

/** The report without its title line (the site has its own header). */
export function withoutTitle(markdown: string): string {
  return markdown.replace(/^# .*\n+/, '')
}

/** The body of one `## heading` section, up to the next `#`/`##` heading; '' if there is none. */
export function extractSection(markdown: string, heading: string): string {
  const lines = markdown.split('\n')
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`)

  if (start === -1) {
    return ''
  }

  const end = lines.findIndex((line, i) => i > start && /^#{1,2} /.test(line))

  return lines.slice(start + 1, end === -1 ? undefined : end).join('\n').trim()
}

import { useMemo, useState } from 'react'
import { renderMarkdown, withoutTitle } from '../lib/report'
import { routeHref } from '../lib/routes'

/** The whole RAPORT.md, with a table of contents (open by default on wide screens). */
export function Report({ markdown }: { markdown: string }) {
  const { html, toc } = useMemo(() => renderMarkdown(withoutTitle(markdown)), [markdown])
  const [tocOpen, setTocOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches)

  return (
    <div className="grid gap-4 sm:gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav
        data-testid="report-toc"
        aria-label="Spis treści raportu"
        className="text-sm lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto"
      >
        <details
          open={tocOpen}
          onToggle={(event) => setTocOpen(event.currentTarget.open)}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-slate-900 lg:min-h-0 lg:py-0">Spis treści</summary>
          <ul className="mt-2 space-y-0.5">
            {toc.map((entry) => (
              <li key={entry.id} className={entry.level === 3 ? 'pl-3' : ''}>
                <a
                  href={routeHref('raport', entry.id)}
                  className={`block rounded px-2 py-2 hover:bg-slate-100 lg:py-1 ${entry.level === 2 ? 'font-medium text-slate-800' : 'text-slate-600'}`}
                >
                  {entry.text}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </nav>
      <article
        data-testid="report"
        className="prose prose-sm prose-slate max-w-none rounded-xl border border-slate-200 bg-white p-4 break-words sm:prose-base sm:p-8 prose-a:text-emerald-700 prose-img:h-auto prose-img:max-w-full prose-th:align-bottom"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}

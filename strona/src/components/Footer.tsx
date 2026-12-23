import { REPO_URL } from '../lib/report'
import type { Params } from '../types'

export function Footer({ params }: { params: Params | null }) {
  const built = new Date(__BUILD_DATE__).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <footer className="bg-pine-900 text-pine-200">
      <div className="mx-auto max-w-7xl grid gap-x-10 gap-y-3 px-4 pt-8 pb-28 text-sm sm:px-6 sm:pb-10 md:grid-cols-[2fr_1fr]">
        <p>
          To analiza pomocnicza, nie wycena ani porada prawna. Przed zakupem sprawdź konkretną działkę w gminie
          (MPZP, warunki zabudowy, plan ogólny), w księdze wieczystej i na mapach zagrożenia powodziowego.
        </p>
        <p>
          {params && <>Stan danych: {params.stan_na} · </>}
          wersja {__APP_VERSION__} · zbudowano {built} ·{' '}
          <a href={REPO_URL} className="underline hover:text-white">kod i dane na GitHubie</a>
        </p>
      </div>
    </footer>
  )
}

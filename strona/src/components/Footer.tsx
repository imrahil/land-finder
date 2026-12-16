import { REPO_URL } from '../lib/report'

export function Footer() {
  const built = new Date(__BUILD_DATE__).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl space-y-1 px-4 pt-6 pb-24 text-sm text-slate-500 sm:px-6 sm:pb-6">
        <p>
          To analiza pomocnicza, nie wycena ani porada prawna. Przed zakupem sprawdź konkretną działkę w gminie
          (MPZP, warunki zabudowy, plan ogólny), w księdze wieczystej i na mapach zagrożenia powodziowego.
        </p>
        <p>
          Wersja {__APP_VERSION__} · zbudowano {built} ·{' '}
          <a href={REPO_URL} className="underline hover:text-slate-700">kod i dane na GitHubie</a>
        </p>
      </div>
    </footer>
  )
}

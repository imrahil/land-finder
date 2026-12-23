import { formatBytes } from '../lib/format'
import type { DataFile } from '../types'

const DESCRIPTIONS: Record<string, string> = {
  'ranking.csv': 'Ranking: oceny, ceny a budżet, dojazd i uwagi dla każdej miejscowości',
  'metryki_miejscowosci.csv': 'Wskaźniki przestrzenne: hałas, woda, dojazd, uciążliwości, otoczenie',
  'ceny_miejscowosci.csv': 'Ceny działek w miejscowościach, ze źródłami',
  'ceny_gminy.csv': 'Ceny działek w gminach, ze źródłami',
  'plany_ogolne.csv': 'Statusy planów ogólnych gmin',
  'oferty.csv': 'Wybrane ogłoszenia działek, z datą sprawdzenia i linkami',
  'dzialki.csv': 'Sprawdzone działki ewidencyjne: granice, wysokość, odległości, sieci, MPZP, powódź',
  'miejscowosci.geojson': 'Miejscowości z oceną (GeoJSON, np. do QGIS)',
  'warstwy.geojson': 'Drogi ekspresowe, linie WN, wiatraki i korytarze lotniska (GeoJSON)',
  'parametry.json': 'Budżet, progi i wagi użyte w ocenie',
  'README.md': 'Opis plików i kolumn',
}

export function DataFiles({ files }: { files: DataFile[] }) {
  return (
    <div>
      <ul data-testid="data-files" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <li>
          <a href="./RAPORT.md" download className="block h-full rounded-2xl bg-moss-100 p-4 transition-colors hover:bg-canola-400">
            <div className="font-bold text-pine-950">RAPORT.md</div>
            <div className="text-sm text-moss-600">Cały raport w Markdownie</div>
          </a>
        </li>
        {files.map((file) => (
          <li key={file.name}>
            <a
              href={`./dane/${file.name}`}
              download
              className="block h-full rounded-2xl bg-moss-100 p-4 transition-colors hover:bg-canola-400"
            >
              <div className="font-bold text-pine-950">{file.name}</div>
              <div className="text-sm text-moss-600">{DESCRIPTIONS[file.name] ?? 'Plik z katalogu dane/'}</div>
              <div className="mt-1 text-[13px] text-moss-600">{formatBytes(file.bytes)}</div>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-4xl text-sm text-moss-500">
        Dane przestrzenne: © Overture Maps Foundation, w tym © współtwórcy OpenStreetMap (ODbL) i punkty adresowe
        PRG (GUGiK); Copernicus DEM GLO-30 © DLR e.V. 2010–2014 i © Airbus Defence and Space GmbH 2014–2018
        (program Copernicus UE i ESA). Ceny: ogłoszenia (adresowo.pl, otodom.pl, domiporta.pl) i Rejestr Cen
        Nieruchomości (przez dzialkopedia.pl). Działki: Geoportal.gov.pl (GUGiK), Starostwo Powiatowe w Żninie
        i mapy zagrożenia powodziowego ISOK; szczegółowe źródła są w raporcie.
      </p>
    </div>
  )
}

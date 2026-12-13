/**
 * Kopiuje raport i dane z katalogu głównego repozytorium do public/, skąd Vite bierze je
 * do strony (npm run dev / build / e2e uruchamiają ten skrypt same).
 *
 *   ../RAPORT.md      -> public/RAPORT.md
 *   ../dane/*         -> public/dane/*         (+ public/dane/pliki.json: lista plików do pobrania)
 *   ../ilustracje/*   -> public/ilustracje/*   (obrazki, do których odwołuje się raport)
 *
 * Strona czyta dane w przeglądarce, więc po zmianie danych na main wystarczy nowy build:
 * workflow .github/workflows/deploy.yml robi go przy każdym pushu na main.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repo = resolve(site, '..')
const source = join(repo, 'dane')
const target = join(site, 'public', 'dane')

// Bez tych plików strona się nie wczyta, więc lepiej przerwać build niż opublikować pustą stronę.
const REQUIRED = ['RAPORT.md', 'dane/ranking.csv', 'dane/parametry.json', 'dane/warstwy.geojson']
const missing = REQUIRED.filter((path) => !existsSync(join(repo, path)))

if (missing.length > 0) {
  console.error(`Brak plików: ${missing.join(', ')}. Uruchom najpierw python3 skrypty/03_ocena.py dane.`)
  process.exit(1)
}

rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
copyFileSync(join(repo, 'RAPORT.md'), join(site, 'public', 'RAPORT.md'))

const files = readdirSync(source)
  .filter((name) => /\.(csv|geojson|json|md)$/.test(name))
  .sort()

for (const name of files) {
  copyFileSync(join(source, name), join(target, name))
}

const manifest = files.map((name) => ({ name, bytes: statSync(join(source, name)).size }))

const imagesSource = join(repo, 'ilustracje')
const imagesTarget = join(site, 'public', 'ilustracje')

rmSync(imagesTarget, { recursive: true, force: true })

const images = existsSync(imagesSource) ? readdirSync(imagesSource).filter((name) => /\.(jpg|png)$/.test(name)) : []

if (images.length > 0) {
  mkdirSync(imagesTarget, { recursive: true })
}

for (const name of images) {
  copyFileSync(join(imagesSource, name), join(imagesTarget, name))
}

writeFileSync(join(target, 'pliki.json'), `${JSON.stringify(manifest, null, 1)}\n`)
console.log(`Skopiowano RAPORT.md, ${files.length} plików z dane/ i ${images.length} z ilustracje/ do public/.`)

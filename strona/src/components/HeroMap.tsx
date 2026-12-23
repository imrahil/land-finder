import { useMemo, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import { formatPrice } from '../lib/format'
import { layerPath, project, toPercent, VIEW } from '../lib/schematic'
import type { BudgetStatus, Place } from '../types'

const RINGS = [30, 20, 10]

const DOTS: Record<BudgetStatus, { radius: number, className: string }> = {
  'mieści się': { radius: 0.85, className: 'fill-canola-400' },
  'na granicy': { radius: 0.7, className: 'fill-pine-900 stroke-canola-400' },
  'ponad budżet': { radius: 0.5, className: 'fill-pine-400' },
}

interface HeroMapProps {
  places: Place[]
  layers: FeatureCollection
  favourites: string[]
  onSelect: (key: string) => void
}

/** The ranking as a schematic map drawn from the data: yellow villages fit the budget, red ones are the favourites. */
export function HeroMap({ places, layers, favourites, onSelect }: HeroMapProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const paths = useMemo(() => ({
    corridors: layerPath(layers, (name) => name.includes('korytarz')),
    runway: layerPath(layers, (name) => name.includes('pas startowy')),
    roads: layerPath(layers, (name) => name === 'Droga ekspresowa'),
    planned: layerPath(layers, (name) => name === 'Droga ekspresowa w budowie'),
  }), [layers])
  // Places within the budget are drawn last, on top of the others.
  const dots = useMemo(() => places
    .filter((place) => place.ranked)
    .map((place) => ({ place, favourite: favourites.includes(place.name), ...project(place.lat, place.lon) }))
    .sort((a, b) => Number(a.favourite) - Number(b.favourite) || b.place.budgetDiffPct - a.place.budgetDiffPct), [places, favourites])
  const labelled = dots.filter(({ place, favourite }) => favourite || place.budgetRank === 1)
  const active = dots.find(({ place }) => place.key === hovered)

  return (
    <div className="relative" style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}>
      <svg
        role="img"
        aria-label="Schemat okolic Bydgoszczy: miejscowości w budżecie, na granicy i ponad budżetem, drogi ekspresowe i lotnisko"
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        {RINGS.map((radius) => (
          <circle key={radius} r={radius} className="fill-pine-600/20 stroke-white/15" strokeWidth="0.08" />
        ))}
        <path d={paths.corridors} className="fill-white/6" />
        {/* Roads run off the picture on the other sides, but stop above the legend. */}
        <clipPath id="hero-roads">
          <rect x="-200" y="-200" width="400" height={200 + VIEW.y + VIEW.height} />
        </clipPath>
        <g clipPath="url(#hero-roads)" fill="none" className="stroke-white/50" strokeWidth="0.35">
          <path d={paths.planned} strokeDasharray="0.9 0.7" />
          <path d={paths.roads} strokeLinejoin="round" />
        </g>
        <path d={paths.runway} fill="none" className="stroke-white" strokeWidth="0.6" />
        <rect x="-0.6" y="-0.6" width="1.2" height="1.2" className="fill-white" />
        {dots.map(({ place, favourite, x, y }) => {
          const dot = DOTS[place.budget]

          return (
            <g key={place.key} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
              {favourite && <circle r="1.1" className="hero-pulse fill-poppy-500" />}
              <circle
                r={favourite ? 1.1 : dot.radius}
                className={`hero-dot ${favourite ? 'fill-poppy-500 stroke-white' : dot.className}`}
                strokeWidth="0.28"
                style={{ animationDelay: `${Math.round(Math.hypot(x, y) * 28)}ms` }}
              />
              <circle
                r="1.4"
                data-testid="hero-dot"
                fill="transparent"
                className="cursor-pointer"
                onPointerEnter={() => setHovered(place.key)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => onSelect(place.key)}
              />
            </g>
          )
        })}
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-[13px] leading-tight sm:text-sm">
        <span className="absolute translate-x-2.5 -translate-y-1/2 font-bold text-white" style={toPercent({ x: 0, y: 0 })}>Bydgoszcz</span>
        {[10, 20].map((radius) => (
          <span key={radius} className="absolute -translate-x-1/2 -translate-y-1/2 bg-pine-800 px-1 text-[13px] text-pine-200" style={toPercent({ x: 0, y: -radius })}>
            {radius} km
          </span>
        ))}
        {!active && labelled.map(({ place, favourite, x, y }) => (
          <span
            key={place.key}
            className={`absolute -translate-x-1/2 translate-y-2.5 rounded-full px-2.5 py-1 font-bold whitespace-nowrap ${favourite ? 'bg-poppy-600 text-white' : 'bg-canola-400 text-pine-950'}`}
            style={toPercent({ x, y })}
          >
            {place.name}
          </span>
        ))}
        {active && (
          <span
            className="absolute z-10 -translate-x-1/2 translate-y-3 rounded-xl bg-white px-3 py-2 whitespace-nowrap text-pine-950 shadow-lg"
            style={toPercent(active)}
          >
            <b className="block">{active.place.name}</b>
            {active.place.rank}. miejsce · ocena {active.place.score} · {formatPrice(active.place.price)}
          </span>
        )}
      </div>
    </div>
  )
}

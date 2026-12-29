import { useMemo } from 'react'
import { NO_CITY_SELECTION, selectByTabela } from '../../domain/resolveCityFilterSelection'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import type { CitySummary } from '../../domain/summarizeByCity'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { useFilterStore } from '../../state/useFilterStore'
import { formatCount, formatPercentage, formatPoints } from './format'
import { baselinePosition, buildGapScale, gapBarGeometry, type GapScale } from './gapBarGeometry'

const ROW_COLUMNS = 'grid grid-cols-[minmax(7rem,12rem)_1fr_6rem] items-center gap-3'

interface GapByCityChartProps {
  /** Todas as cidades, mesmo com uma delas filtrada: a escolhida fica em destaque e as outras servem de comparação. */
  cities: CitySummary[]
  storeTabelas: StoreTabela[]
}

/** GAP médio de cada cidade, do menor (menos espaço para negociar) para o maior. Clicar numa cidade filtra o painel. */
export function GapByCityChart({ cities, storeTabelas }: GapByCityChartProps) {
  const selectedCity = useFilterStore((state) => state.city)
  const setCitySelection = useFilterStore((state) => state.setCitySelection)

  const sorted = useMemo(
    () => [...cities].sort((a, b) => (a.averageGap ?? Infinity) - (b.averageGap ?? Infinity)),
    [cities],
  )
  const scale = useMemo(
    () => buildGapScale(cities.map((city) => city.averageGap).filter((gap): gap is number => gap !== null)),
    [cities],
  )

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">GAP médio por cidade</h3>
      <p className="mt-1 text-sm text-muted">
        Do menor para o maior: no topo, onde há menos espaço para negociar. Clique numa cidade para filtrar.
      </p>

      <div className={`${ROW_COLUMNS} mt-4 px-2 pb-1 text-xs text-muted`} aria-hidden="true">
        <span>Cidade</span>
        <span>GAP médio</span>
        <span className="text-right">Inconsistências</span>
      </div>

      <ul>
        {sorted.map((city) => {
          const isSelected = city.city === selectedCity
          return (
            <li key={city.city}>
              <CityBar
                city={city}
                scale={scale}
                isSelected={isSelected}
                isDimmed={selectedCity !== null && !isSelected}
                onClick={() =>
                  setCitySelection(isSelected ? NO_CITY_SELECTION : selectByTabela(city.city, storeTabelas))
                }
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface CityBarProps {
  city: CitySummary
  scale: GapScale
  isSelected: boolean
  isDimmed: boolean
  onClick: () => void
}

function CityBar({ city, scale, isSelected, isDimmed, onClick }: CityBarProps) {
  const label = tabelaDisplayLabel(city.city)
  const gap = city.averageGap
  const details = [
    { label: 'Fidelidade média', value: formatPercentage(city.averageFidelity) },
    { label: 'Limite médio', value: formatPercentage(city.averageLimit) },
    { label: 'GAP médio', value: formatPoints(gap) },
    { label: 'Inconsistências', value: formatCount(city.inconsistencyCount) },
  ]

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={`${label}. ${details.map((detail) => `${detail.label}: ${detail.value}`).join('. ')}`}
      className={`group relative ${ROW_COLUMNS} h-8 w-full rounded-md px-2 text-left text-sm hover:bg-subtle ${
        isSelected ? 'bg-accent-soft' : ''
      }`}
    >
      <span className={`truncate ${isSelected ? 'font-semibold text-ink' : 'text-ink-2'}`}>{label}</span>

      {gap === null ? (
        <span className="text-xs text-muted">Sem dados nos dois arquivos</span>
      ) : (
        <GapBar gap={gap} scale={scale} isDimmed={isDimmed} />
      )}

      <span
        className={`text-right tabular-nums ${city.inconsistencyCount > 0 ? 'font-semibold text-danger' : 'text-muted'}`}
      >
        {formatCount(city.inconsistencyCount)}
      </span>

      <span
        className="pointer-events-none absolute top-full left-52 z-10 hidden w-52 rounded-md border border-line-strong bg-surface p-3 shadow-lg group-hover:block group-focus-visible:block"
        aria-hidden="true"
      >
        <span className="block text-xs font-medium text-ink-2">{label}</span>
        {details.map((detail) => (
          <span key={detail.label} className="mt-1 flex justify-between text-xs">
            <span className="text-muted">{detail.label}</span>
            <span className="font-semibold text-ink tabular-nums">{detail.value}</span>
          </span>
        ))}
      </span>
    </button>
  )
}

function GapBar({ gap, scale, isDimmed }: { gap: number; scale: GapScale; isDimmed: boolean }) {
  const { left, width } = gapBarGeometry(gap, scale)
  const isNegative = gap < 0
  const fill = isDimmed ? 'bg-line-strong' : isNegative ? 'bg-status-critical' : 'bg-bar'

  // As margens laterais reservam lugar para o valor escrito na ponta da barra.
  return (
    <span className={`relative block h-full mr-16 ${scale.min < 0 ? 'ml-16' : ''}`}>
      <span className="absolute inset-y-0 w-px bg-line-strong" style={{ left: `${baselinePosition(scale)}%` }} />
      <span
        className={`absolute top-2 h-4 ${isNegative ? 'rounded-l' : 'rounded-r'} ${fill}`}
        style={{ left: `${left}%`, width: `${width}%` }}
      />
      <span
        className={`absolute top-1.5 text-sm whitespace-nowrap text-ink tabular-nums ${isNegative ? '-translate-x-full pr-1.5' : 'pl-1.5'}`}
        style={{ left: `${isNegative ? left : left + width}%` }}
      >
        {formatPoints(gap)}
      </span>
    </span>
  )
}

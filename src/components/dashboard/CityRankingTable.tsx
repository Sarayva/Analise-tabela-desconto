import { selectByTabela } from '../../domain/resolveCityFilterSelection'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import type { CitySummary } from '../../domain/summarizeByCity'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { useFilterStore } from '../../state/useFilterStore'
import { formatCount, formatPercentage, formatPoints } from './format'
import { SortableTableHeader } from './SortableTableHeader'
import { useSortableRows } from './useSortableRows'

interface CityRankingTableProps {
  cities: CitySummary[]
  storeTabelas: StoreTabela[]
}

export function CityRankingTable({ cities, storeTabelas }: CityRankingTableProps) {
  const setCitySelection = useFilterStore((state) => state.setCitySelection)
  const { sorted, sortKey, direction, toggleSort } = useSortableRows<CitySummary, keyof CitySummary>(
    cities,
    'averageGap',
    'desc',
  )

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Ranking de cidades</h3>
      <p className="mt-1 text-sm text-muted">
        Clique numa coluna para ordenar, ou numa cidade para filtrar o painel por ela.
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead>
            <tr>
              <SortableTableHeader label="Cidade" columnKey="city" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTableHeader
                label="Fidelidade"
                columnKey="averageFidelity"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Limite"
                columnKey="averageLimit"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader label="GAP" columnKey="averageGap" align="right" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTableHeader
                label="Categorias"
                columnKey="categoryCount"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Registros"
                columnKey="recordCount"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Inconsistências"
                columnKey="inconsistencyCount"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sorted.map((city) => (
              <tr key={city.city} className="hover:bg-subtle">
                <td className="px-3 py-2 font-medium">
                  <button
                    type="button"
                    onClick={() => setCitySelection(selectByTabela(city.city, storeTabelas))}
                    className="text-ink hover:link"
                  >
                    {tabelaDisplayLabel(city.city)}
                  </button>
                </td>
                <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPercentage(city.averageFidelity)}</td>
                <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPercentage(city.averageLimit)}</td>
                <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPoints(city.averageGap)}</td>
                <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatCount(city.categoryCount)}</td>
                <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatCount(city.recordCount)}</td>
                <td
                  className={`px-3 py-2 text-right tabular-nums ${city.inconsistencyCount > 0 ? 'font-medium text-danger' : 'text-ink-2'}`}
                >
                  {formatCount(city.inconsistencyCount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { useState } from 'react'
import type { CategorySummary, CityExtreme } from '../../domain/summarizeByCategory'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { useFilterStore } from '../../state/useFilterStore'
import { formatCount, formatDecimal, formatPercentage, formatPoints } from './format'
import { SortableTableHeader } from './SortableTableHeader'
import { useSortableRows } from './useSortableRows'

interface CategoryAnalysisTableProps {
  categories: CategorySummary[]
}

export function CategoryAnalysisTable({ categories }: CategoryAnalysisTableProps) {
  const { sorted, sortKey, direction, toggleSort } = useSortableRows<CategorySummary, keyof CategorySummary>(
    categories,
    'averageGap',
    'desc',
  )
  const [expandedCode, setExpandedCode] = useState<number | null>(null)

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Análise por categoria</h3>
      <p className="mt-1 text-sm text-muted">
        {formatCount(categories.length)} categorias com dados nos dois arquivos. Clique numa categoria para ver em quais
        cidades ela tem o maior e o menor desconto.
      </p>

      <div className="mt-3 max-h-[max(24rem,calc(100vh-12rem))] overflow-auto rounded-md border border-line">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_var(--line)]">
            <tr>
              <SortableTableHeader
                label="Código"
                columnKey="categoryCode"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Categoria"
                columnKey="categoryDescription"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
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
              <SortableTableHeader
                label="GAP médio"
                columnKey="averageGap"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader label="Mín." columnKey="minGap" align="right" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTableHeader label="Máx." columnKey="maxGap" align="right" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTableHeader
                label="Mediana"
                columnKey="medianGap"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Cidades"
                columnKey="cityCount"
                align="right"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sorted.map((category) => (
              <CategoryRow
                key={category.categoryCode}
                category={category}
                expanded={expandedCode === category.categoryCode}
                onToggle={() =>
                  setExpandedCode((current) => (current === category.categoryCode ? null : category.categoryCode))
                }
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CategoryRow({
  category,
  expanded,
  onToggle,
}: {
  category: CategorySummary
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <>
      <tr className="cursor-pointer hover:bg-subtle" onClick={onToggle}>
        <td className="px-3 py-2 text-muted">{category.categoryCode}</td>
        <td className="px-3 py-2 font-medium text-ink">
          <button type="button" aria-expanded={expanded} className="flex items-center gap-2 text-left">
            <span aria-hidden="true" className={`text-muted transition-transform ${expanded ? 'rotate-90' : ''}`}>
              ›
            </span>
            {category.categoryDescription}
          </button>
        </td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPercentage(category.averageFidelity)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPercentage(category.averageLimit)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPoints(category.averageGap)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPoints(category.minGap)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPoints(category.maxGap)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatPoints(category.medianGap)}</td>
        <td className="px-3 py-2 text-right text-ink-2 tabular-nums">{formatCount(category.cityCount)}</td>
      </tr>
      {expanded && (
        <tr className="bg-subtle">
          <td colSpan={9} className="px-3 py-3 text-xs text-ink-2">
            <div className="grid gap-2 sm:grid-cols-4">
              <ExtremeInfo label="Maior desconto Fidelidade" extreme={category.cityWithMaxFidelity} unit="%" />
              <ExtremeInfo label="Menor desconto Fidelidade" extreme={category.cityWithMinFidelity} unit="%" />
              <ExtremeInfo label="Maior GAP" extreme={category.cityWithMaxGap} unit=" p.p." />
              <ExtremeInfo label="Menor GAP" extreme={category.cityWithMinGap} unit=" p.p." />
            </div>
            <FilterByCategoryButton categoryCode={category.categoryCode} />
          </td>
        </tr>
      )}
    </>
  )
}

function FilterByCategoryButton({ categoryCode }: { categoryCode: number }) {
  const setCategoryCode = useFilterStore((state) => state.setCategoryCode)
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        setCategoryCode(categoryCode)
      }}
      className="mt-3 link"
    >
      Filtrar o painel por esta categoria
    </button>
  )
}

function ExtremeInfo({ label, extreme, unit }: { label: string; extreme: CityExtreme | null; unit: string }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className="font-medium text-ink">
        {extreme ? `${tabelaDisplayLabel(extreme.city)} (${formatDecimal(extreme.value)}${unit})` : '—'}
      </p>
    </div>
  )
}

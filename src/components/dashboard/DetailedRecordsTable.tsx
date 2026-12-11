import { useEffect, useMemo, useState } from 'react'
import { resolveAdjustedValues, adjustmentKey } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord, GapSituation } from '../../domain/types'
import { useAdjustmentsStore, useHistoryCapacity } from '../../state/useAdjustmentsStore'
import { useAuthorName } from '../../state/useAuthorStore'
import { formatAdjustmentAuthorship } from './adjustmentAuthorship'
import { AuthorRequiredNotice } from './AuthorRequiredNotice'
import { formatCount, formatPercentage, formatPoints } from './format'
import { HistoryCapacityNotice } from './HistoryCapacityNotice'
import { normalizeSearchText } from './normalizeSearchText'
import { SortableTableHeader } from './SortableTableHeader'
import { TrendIndicator } from './TrendIndicator'
import { useSortableRows } from './useSortableRows'

const PAGE_SIZE_OPTIONS = [25, 50, 100, 200]

const SITUATION_LABEL: Record<GapSituation | 'sem_par', string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
  sem_par: 'Sem par',
}

interface DetailedRecordsTableProps {
  records: DiscountRecord[]
}

export function DetailedRecordsTable({ records }: DetailedRecordsTableProps) {
  const [searchText, setSearchText] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(50)

  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const setFidelityAdjustment = useAdjustmentsStore((state) => state.setFidelityAdjustment)
  const setLimitAdjustment = useAdjustmentsStore((state) => state.setLimitAdjustment)
  const clearAdjustment = useAdjustmentsStore((state) => state.clearAdjustment)
  const authorName = useAuthorName()
  const historyCapacity = useHistoryCapacity()
  const canAdjust = authorName !== '' && historyCapacity.status !== 'cheio'

  const searched = useMemo(() => {
    const needle = normalizeSearchText(searchText.trim())
    if (needle === '') return records
    return records.filter(
      (record) =>
        normalizeSearchText(tabelaDisplayLabel(record.city)).includes(needle) ||
        normalizeSearchText(record.categoryDescription).includes(needle) ||
        String(record.categoryCode).includes(needle),
    )
  }, [records, searchText])

  const { sorted, sortKey, direction, toggleSort } = useSortableRows<DiscountRecord, keyof DiscountRecord>(
    searched,
    'gap',
    'asc',
  )

  useEffect(() => {
    setPageIndex(0)
  }, [records, searchText])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPageIndex = Math.min(pageIndex, pageCount - 1)
  const pageRows = sorted.slice(currentPageIndex * pageSize, currentPageIndex * pageSize + pageSize)

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-800">Tabela detalhada</h2>
      <p className="text-xs text-slate-500">
        Todos os registros do filtro atual. Ordenado por GAP (mais problemático primeiro) por padrão — clique numa
        coluna para mudar. Use "Fidelidade ajustada"/"Limite ajustado" pra corrigir uma inconsistência — fica salvo
        neste navegador e entra na exportação da tabela completa (veja acima, nas cidades com inconsistência).
      </p>

      {authorName === '' && (
        <div className="mt-3">
          <AuthorRequiredNotice />
        </div>
      )}
      {historyCapacity.status !== 'ok' && (
        <div className="mt-3">
          <HistoryCapacityNotice capacity={historyCapacity} />
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Buscar por cidade, categoria ou código..."
          className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
        />
        <span className="text-xs text-slate-500">{formatCount(sorted.length)} registros encontrados</span>
      </div>

      <div className="mt-3 overflow-x-auto rounded-md border border-slate-100">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <SortableTableHeader label="Cidade" columnKey="city" sortKey={sortKey} direction={direction} onSort={toggleSort} />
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
                label="Desconto Fidelidade"
                columnKey="fidelityPercentage"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader
                label="Desconto Limite"
                columnKey="limitPercentage"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <SortableTableHeader label="GAP" columnKey="gap" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTableHeader
                label="Situação"
                columnKey="situation"
                sortKey={sortKey}
                direction={direction}
                onSort={toggleSort}
              />
              <th className="whitespace-nowrap border-l border-slate-200 px-3 py-2 font-medium text-slate-600">
                Fidelidade ajustada
              </th>
              <th className="whitespace-nowrap px-3 py-2 font-medium text-slate-600">Limite ajustado</th>
              <th className="whitespace-nowrap px-3 py-2 font-medium text-slate-600">GAP ajustado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-3 py-6 text-center text-sm text-slate-500">
                  Nenhum registro encontrado para a busca "{searchText}".
                </td>
              </tr>
            ) : (
              pageRows.map((record) => {
                const key = adjustmentKey(record.city, record.categoryCode)
                const adjustment = adjustments[key]
                const adjusted = resolveAdjustedValues(record, adjustment)
                const hasAdjustment = adjustment !== undefined && (adjustment.fidelity !== null || adjustment.limit !== null)

                return (
                  <tr
                    key={key}
                    className={record.situation === 'inconsistencia' ? 'bg-red-50' : undefined}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{tabelaDisplayLabel(record.city)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">{record.categoryCode}</td>
                    <td className="px-3 py-2.5 text-slate-700">{record.categoryDescription}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                      {formatPercentage(record.fidelityPercentage)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                      {formatPercentage(record.limitPercentage)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-2.5 ${record.situation === 'inconsistencia' ? 'font-medium text-red-700' : 'text-slate-700'}`}
                    >
                      {formatPoints(record.gap)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{SITUATION_LABEL[record.situation]}</td>
                    <td className="border-l border-slate-100 px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          value={adjustment?.fidelity ?? ''}
                          placeholder={formatPercentage(record.fidelityPercentage)}
                          onChange={(event) =>
                            setFidelityAdjustment(
                              record.city,
                              record.categoryCode,
                              event.target.value === '' ? null : Number(event.target.value),
                              authorName,
                            )
                          }
                          disabled={!canAdjust}
                          className="w-24 rounded-md border border-slate-300 px-2 py-1.5 text-right text-sm text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                        <TrendIndicator before={record.fidelityPercentage} after={adjusted.fidelity} />
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          value={adjustment?.limit ?? ''}
                          placeholder={formatPercentage(record.limitPercentage)}
                          onChange={(event) =>
                            setLimitAdjustment(
                              record.city,
                              record.categoryCode,
                              event.target.value === '' ? null : Number(event.target.value),
                              authorName,
                            )
                          }
                          disabled={!canAdjust}
                          className="w-24 rounded-md border border-slate-300 px-2 py-1.5 text-right text-sm text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                        <TrendIndicator before={record.limitPercentage} after={adjusted.limit} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-medium ${adjusted.gap !== null && adjusted.gap < 0 ? 'text-red-700' : 'text-slate-700'}`}
                        >
                          {formatPoints(adjusted.gap)}
                        </span>
                        <TrendIndicator before={record.gap} after={adjusted.gap} />
                        {hasAdjustment && (
                          <button
                            type="button"
                            onClick={() => clearAdjustment(record.city, record.categoryCode, authorName)}
                            disabled={!canAdjust}
                            className="text-xs text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                          >
                            Desfazer
                          </button>
                        )}
                      </div>
                      {hasAdjustment && (
                        <p className="mt-0.5 text-xs text-slate-500">{formatAdjustmentAuthorship(adjustment)}</p>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <label className="flex items-center gap-2">
          Linhas por página
          <select
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value))
              setPageIndex(0)
            }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-700"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPageIndex === 0}
            onClick={() => setPageIndex((page) => Math.max(0, page - 1))}
            className="rounded-md border border-slate-300 px-2 py-1 disabled:opacity-40"
          >
            Anterior
          </button>
          <span>
            Página {currentPageIndex + 1} de {pageCount}
          </span>
          <button
            type="button"
            disabled={currentPageIndex >= pageCount - 1}
            onClick={() => setPageIndex((page) => Math.min(pageCount - 1, page + 1))}
            className="rounded-md border border-slate-300 px-2 py-1 disabled:opacity-40"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  )
}

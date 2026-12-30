import { type KeyboardEvent, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { needsCorrection, resolveCorrectionStatus } from '../../domain/correctionProgress'
import { adjustmentKey } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { useFilterStore } from '../../state/useFilterStore'
import { useNavigationStore } from '../../state/useNavigationStore'
import { ColumnFilter } from './ColumnFilter'
import { DetailedRecordRow } from './DetailedRecordRow'
import { formatCount } from './format'
import { findNextCell } from './gridNavigation'
import { normalizeSearchText } from './normalizeSearchText'
import {
  listColumnOptions,
  matchesColumnFilters,
  type RecordColumn,
  type RecordColumnFilters,
  setColumnFilter,
} from './recordColumnFilters'
import { SortableTableHeader } from './SortableTableHeader'
import { useSortableRows } from './useSortableRows'

const PAGE_SIZE_OPTIONS = [25, 50, 100, 200]

const COLUMNS: { key: RecordColumn; label: string; align?: 'right' }[] = [
  { key: 'city', label: 'Cidade' },
  { key: 'categoryCode', label: 'Código', align: 'right' },
  { key: 'categoryDescription', label: 'Categoria' },
  { key: 'fidelityPercentage', label: 'Fidelidade', align: 'right' },
  { key: 'limitPercentage', label: 'Limite', align: 'right' },
  { key: 'gap', label: 'GAP', align: 'right' },
  { key: 'situation', label: 'Situação' },
]

interface DetailedRecordsTableProps {
  /** Registros que passaram por todos os filtros da tela. */
  records: DiscountRecord[]
  /** Os mesmos filtros, menos o de situação: onde procurar o que ainda falta corrigir. */
  recordsInScope: DiscountRecord[]
}

export function DetailedRecordsTable({ records, recordsInScope }: DetailedRecordsTableProps) {
  const [searchText, setSearchText] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(50)

  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const setSituation = useFilterStore((state) => state.setSituation)

  const [columnFilters, setColumnFilters] = useState<RecordColumnFilters>({})
  // O filtro de Situação vale para os ajustes de quando foi aplicado: a linha
  // corrigida continua na tela em vez de sumir no meio da digitação.
  const [filteredAdjustments, setFilteredAdjustments] = useState(adjustments)
  const columnFilterCount = Object.keys(columnFilters).length

  const currentPendingKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const record of recordsInScope) {
      const key = adjustmentKey(record.city, record.categoryCode)
      if (needsCorrection(resolveCorrectionStatus(record, adjustments[key]))) keys.add(key)
    }
    return keys
  }, [recordsInScope, adjustments])

  // As chaves são fixadas no clique: a linha não some no meio da digitação
  // assim que o valor parcial já resolve a inconsistência.
  const [pendingKeys, setPendingKeys] = useState<ReadonlySet<string> | null>(() =>
    useNavigationStore.getState().startsWithPending ? currentPendingKeys : null,
  )

  // Outro recorte de dados sempre começa da primeira página.
  const [previousRecords, setPreviousRecords] = useState(records)
  if (records !== previousRecords) {
    setPreviousRecords(records)
    setPageIndex(0)
  }

  function showOnlyPending() {
    setPendingKeys(currentPendingKeys)
    // Inconsistência criada por ajuste vem "Regular" ou "Sem par" da planilha: o filtro de situação a esconderia.
    setSituation(null)
    setColumnFilters((filters) => setColumnFilter(filters, 'situation', undefined))
    setPageIndex(0)
  }

  function changeColumnFilter(column: RecordColumn, selected: ReadonlySet<string> | undefined) {
    setColumnFilters(setColumnFilter(columnFilters, column, selected))
    if (column === 'situation') setFilteredAdjustments(adjustments)
    setPageIndex(0)
  }

  function showAll() {
    setPendingKeys(null)
    setPageIndex(0)
  }

  const searched = useMemo(() => {
    const needle = normalizeSearchText(searchText.trim())
    return records.filter((record) => {
      if (pendingKeys && !pendingKeys.has(adjustmentKey(record.city, record.categoryCode))) return false
      return (
        needle === '' ||
        normalizeSearchText(tabelaDisplayLabel(record.city)).includes(needle) ||
        normalizeSearchText(record.categoryDescription).includes(needle) ||
        String(record.categoryCode).includes(needle)
      )
    })
  }, [records, searchText, pendingKeys])

  const filtered = useMemo(
    () => searched.filter((record) => matchesColumnFilters(record, columnFilters, filteredAdjustments)),
    [searched, columnFilters, filteredAdjustments],
  )

  /** Como no Excel, a lista de uma coluna mostra só o que os filtros das outras deixam passar. */
  function listOptions(column: RecordColumn) {
    const otherFilters = setColumnFilter(columnFilters, column, undefined)
    const candidates = searched.filter((record) => matchesColumnFilters(record, otherFilters, filteredAdjustments))
    return listColumnOptions(candidates, column, adjustments)
  }

  const { sorted, sortKey, direction, toggleSort } = useSortableRows<DiscountRecord, keyof DiscountRecord>(
    filtered,
    'gap',
    'asc',
  )

  // Em "só o que falta", as criadas por ajuste vêm primeiro: o GAP da planilha
  // delas é bom, e a ordenação as jogaria para as últimas páginas.
  const ordered = useMemo(() => {
    if (pendingKeys === null) return sorted
    const isOriginal = (record: DiscountRecord) => Number(record.situation === 'inconsistencia')
    return [...sorted].sort((a, b) => isOriginal(a) - isOriginal(b))
  }, [sorted, pendingKeys])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPageIndex = Math.min(pageIndex, pageCount - 1)
  const pageRows = ordered.slice(currentPageIndex * pageSize, currentPageIndex * pageSize + pageSize)

  /** Anda pelos campos como numa planilha, abrindo a página vizinha ao passar da primeira ou da última linha. */
  function handleKeyDown(event: KeyboardEvent<HTMLTableSectionElement>) {
    const input = event.target
    if (!(input instanceof HTMLInputElement) || event.altKey || event.ctrlKey || event.metaKey) return
    const tableBody = event.currentTarget
    const row = Array.from(tableBody.rows).findIndex((candidate) => candidate.contains(input))
    const inputs = Array.from(tableBody.rows[row].querySelectorAll('input'))
    const next = findNextCell({ row, column: inputs.indexOf(input) }, event, inputs.length)
    if (!next) return

    const pageStep = next.row < 0 ? -1 : next.row >= tableBody.rows.length ? 1 : 0
    const nextPageIndex = currentPageIndex + pageStep
    if (nextPageIndex < 0 || nextPageIndex >= pageCount) {
      // Não há mais linhas: o Tab sai da tabela, e as setas não podem alterar o valor.
      if (event.key !== 'Tab') event.preventDefault()
      return
    }

    event.preventDefault()
    // A página nova precisa estar na tela antes de receber o foco.
    if (pageStep !== 0) flushSync(() => setPageIndex(nextPageIndex))
    const nextRow = pageStep === 0 ? next.row : pageStep === 1 ? 0 : tableBody.rows.length - 1
    tableBody.rows[nextRow].querySelectorAll('input')[next.column].focus()
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Tabela detalhada</h3>
      <p className="mt-1 text-sm text-muted">
        Digite o novo valor ao lado do atual para corrigir, ou use "Inverter" se a Fidelidade e o Limite estiverem
        trocados. Enter vai para a linha de baixo e Tab para o campo ao lado. Os ajustes ficam salvos neste navegador e
        não alteram a planilha enviada.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value)
            setPageIndex(0)
          }}
          aria-label="Buscar por cidade, categoria ou código"
          placeholder="Buscar por cidade, categoria ou código..."
          className="w-full max-w-xs rounded-md border border-line-strong px-3 py-1.5 text-sm text-ink-2"
        />
        {pendingKeys !== null ? (
          <button
            type="button"
            onClick={showAll}
            className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
          >
            Mostrar todos os registros
          </button>
        ) : (
          currentPendingKeys.size > 0 && (
            <button
              type="button"
              onClick={showOnlyPending}
              className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
            >
              Mostrar só o que falta corrigir ({formatCount(currentPendingKeys.size)})
            </button>
          )
        )}
        {columnFilterCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setColumnFilters({})
              setPageIndex(0)
            }}
            className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
          >
            Limpar filtros das colunas ({columnFilterCount})
          </button>
        )}
        <span className="ml-auto text-xs text-muted" role="status">
          {formatCount(sorted.length)} {sorted.length === 1 ? 'registro' : 'registros'}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto border-y border-line">
        <table className="min-w-full divide-y divide-line text-left text-sm max-[1400px]:[&_th]:px-1.5 [&_th:first-child]:border-l-4 [&_th:first-child]:border-l-transparent [&_th:first-child]:pl-2">
          <thead className="bg-subtle">
            <tr>
              {COLUMNS.map(({ key, label, align }) => (
                <SortableTableHeader
                  key={key}
                  label={label}
                  columnKey={key}
                  sortKey={sortKey}
                  direction={direction}
                  onSort={toggleSort}
                  align={align}
                >
                  <ColumnFilter
                    label={label}
                    getOptions={() => listOptions(key)}
                    selected={columnFilters[key]}
                    onChange={(selected) => changeColumnFilter(key, selected)}
                  />
                </SortableTableHeader>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line" onKeyDown={handleKeyDown}>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-sm text-muted">
                  {columnFilterCount > 0
                    ? 'Nenhum registro com os filtros das colunas.'
                    : searchText.trim() === ''
                      ? 'Nenhum registro a corrigir com os filtros atuais.'
                      : `Nenhum registro encontrado para a busca "${searchText}".`}
                </td>
              </tr>
            ) : (
              pageRows.map((record) => {
                const key = adjustmentKey(record.city, record.categoryCode)
                return <DetailedRecordRow key={key} record={record} adjustment={adjustments[key]} />
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <label className="flex items-center gap-2">
          Linhas por página
          <select
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value))
              setPageIndex(0)
            }}
            className="rounded-md border border-line-strong bg-surface px-2 py-1 text-ink-2"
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
            className="rounded-md border border-line-strong px-2 py-1 disabled:opacity-40"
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
            className="rounded-md border border-line-strong px-2 py-1 disabled:opacity-40"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  )
}

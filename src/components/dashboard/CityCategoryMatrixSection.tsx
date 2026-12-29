import { useCallback, useMemo, useState } from 'react'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { matrixKey } from '../../domain/buildCityCategoryMatrix'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import { percentile } from '../../domain/statistics'
import { isOutOfTownTabela, tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord, GapSituation } from '../../domain/types'
import { useThemeStore } from '../../state/useThemeStore'
import {
  ABSENT_CELL_COLOR,
  DARK_PALETTE,
  LIGHT_PALETTE,
  divergingColor,
  readableTextColor,
  sequentialColor,
  type HeatmapPalette,
} from './colorScale'
import { formatCompactDecimal, formatDecimal, formatPercentage, formatPoints } from './format'
import { Matrix, type MatrixAxisItem, type MatrixCellView, type MatrixColumnGroup } from './Matrix'
import { StoreComparisonTable } from './StoreComparisonTable'

type MatrixMode = 'fidelidade' | 'limite' | 'gap' | 'presenca'

const MODE_LABEL: Record<MatrixMode, string> = {
  gap: 'GAP',
  fidelidade: 'Fidelidade',
  limite: 'Limite',
  presenca: 'Presença',
}

const SITUATION_LABEL: Record<GapSituation, string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
}

interface MatrixBounds {
  fidelityMin: number
  fidelityMax: number
  limitMin: number
  limitMax: number
  /** Percentil 95 da magnitude do GAP — ver o cálculo em `CityCategoryMatrixSection`. */
  maxAbsGap: number
}

interface CellSelection {
  columnKey: string
  rowKey: string
}

interface CityCategoryMatrixSectionProps {
  matrix: CityCategoryMatrix
  /** Cada loja da base oficial com a tabela resolvida — dirige o comparativo por loja específica. Vazio se a base de lojas (enviada em Dados) ainda não foi carregada. */
  storeTabelas: StoreTabela[]
}

export function CityCategoryMatrixSection({ matrix, storeTabelas }: CityCategoryMatrixSectionProps) {
  const palette = useThemeStore((state) => state.theme) === 'dark' ? DARK_PALETTE : LIGHT_PALETTE
  const [mode, setMode] = useState<MatrixMode>('gap')
  const [selection, setSelection] = useState<CellSelection | null>(null)
  const [selectedStoreCodes, setSelectedStoreCodes] = useState<number[]>([])

  const storeByCode = useMemo(() => new Map(storeTabelas.map((store) => [store.storeCode, store])), [storeTabelas])

  const availableStores = useMemo(
    () =>
      storeTabelas
        .filter((store) => !selectedStoreCodes.includes(store.storeCode))
        .sort((a, b) => a.city.localeCompare(b.city, 'pt-BR') || a.storeCode - b.storeCode),
    [storeTabelas, selectedStoreCodes],
  )

  const isComparingStores = selectedStoreCodes.length > 0

  const bounds = useMemo<MatrixBounds>(() => {
    let fidelityMin = 0
    let fidelityMax = 0
    let limitMin = 0
    let limitMax = 0
    const gapMagnitudes: number[] = []
    for (const record of matrix.cellByKey.values()) {
      if (record.fidelityPercentage !== null) {
        fidelityMin = Math.min(fidelityMin, record.fidelityPercentage)
        fidelityMax = Math.max(fidelityMax, record.fidelityPercentage)
      }
      if (record.limitPercentage !== null) {
        limitMin = Math.min(limitMin, record.limitPercentage)
        limitMax = Math.max(limitMax, record.limitPercentage)
      }
      if (record.gap !== null) gapMagnitudes.push(Math.abs(record.gap))
    }
    // Usa o percentil 95 em vez do máximo absoluto: um único outlier não deve
    // esmagar o contraste de cor do resto da matriz — ele só fica com a cor mais saturada.
    const maxAbsGap = percentile(gapMagnitudes, 0.95) ?? 0
    return { fidelityMin, fidelityMax, limitMin, limitMax, maxAbsGap }
  }, [matrix])

  const rows = useMemo<MatrixAxisItem[]>(
    () =>
      matrix.categories.map((category) => ({
        key: String(category.code),
        label: `${category.code} — ${category.description}`,
      })),
    [matrix.categories],
  )

  // Colunas do heatmap — só usadas quando não está comparando lojas
  // específicas (nesse caso a StoreComparisonTable assume, ver abaixo).
  // Dentro do grupo de Maringá o prefixo "Maringá — " seria repetição.
  const columnGroups = useMemo<MatrixColumnGroup[]>(() => {
    const toColumn = (tabela: string): MatrixAxisItem => ({ key: tabela, label: tabela })
    return [
      { label: 'Cidades de fora', columns: matrix.cities.filter(isOutOfTownTabela).map(toColumn) },
      { label: 'Tabelas de Maringá', columns: matrix.cities.filter((city) => !isOutOfTownTabela(city)).map(toColumn) },
    ].filter((group) => group.columns.length > 0)
  }, [matrix.cities])

  function getCell(rowKey: string, columnKey: string): DiscountRecord | undefined {
    const tabela = isComparingStores ? (storeByCode.get(Number(columnKey))?.tabela ?? null) : columnKey
    if (tabela === null) return undefined
    return matrix.cellByKey.get(matrixKey(tabela, Number(rowKey)))
  }

  // Some se a categoria deixou de aparecer (ex.: o filtro de Categoria mudou).
  const selectedCategory = rows.find((row) => row.key === selection?.rowKey)

  const selectedStores = selectedStoreCodes
    .map((code) => storeByCode.get(code))
    .filter((store): store is StoreTabela => store !== undefined)

  // Só as categorias com dado para pelo menos uma das lojas escolhidas —
  // senão a tabela ficaria cheia de linhas "—" em branco pras 271 categorias.
  const relevantCategories = isComparingStores
    ? matrix.categories.filter((category) =>
        selectedStores.some((store) => getCell(String(category.code), String(store.storeCode)) !== undefined),
      )
    : matrix.categories

  const getCellView = useCallback(
    (row: MatrixAxisItem, column: MatrixAxisItem) =>
      buildCellView(
        `${tabelaDisplayLabel(column.key)}, ${row.label}`,
        matrix.cellByKey.get(matrixKey(column.key, Number(row.key))),
        mode,
        bounds,
        palette,
      ),
    [matrix.cellByKey, mode, bounds, palette],
  )

  const handleCellClick = useCallback(
    (row: MatrixAxisItem, column: MatrixAxisItem) => setSelection({ rowKey: row.key, columnKey: column.key }),
    [],
  )

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">
        {isComparingStores ? 'Comparação entre lojas' : 'Cidades × categorias'}
      </h3>
      <p className="mt-1 text-sm text-muted">
        {isComparingStores
          ? `${relevantCategories.length} categorias com dado para pelo menos uma das lojas escolhidas.`
          : 'Clique numa célula para ver Fidelidade, Limite e GAP juntos.'}
      </p>

      {storeTabelas.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-muted">
            Comparar lojas específicas
            <select
              value=""
              onChange={(event) => {
                if (event.target.value) setSelectedStoreCodes((codes) => [...codes, Number(event.target.value)])
              }}
              className="min-w-[14rem] rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink-2"
            >
              <option value="" disabled>
                Adicionar loja...
              </option>
              {availableStores.map((store) => (
                <option key={store.storeCode} value={store.storeCode}>
                  {store.city} — {store.storeCode} — {store.storeName}
                </option>
              ))}
            </select>
          </label>

          {selectedStoreCodes.map((code) => {
            const store = storeByCode.get(code)
            return (
              <span
                key={code}
                className="flex items-center gap-1.5 rounded-full bg-subtle py-1 pl-3 pr-1.5 text-xs text-ink-2"
              >
                {store ? `${store.storeCode} — ${store.storeName}` : code}
                <button
                  type="button"
                  onClick={() => setSelectedStoreCodes((codes) => codes.filter((c) => c !== code))}
                  aria-label="Remover"
                  className="rounded-full px-1.5 text-muted hover:bg-line hover:text-ink"
                >
                  ×
                </button>
              </span>
            )
          })}

          {isComparingStores && (
            <button
              type="button"
              onClick={() => setSelectedStoreCodes([])}
              className="text-xs link"
            >
              Limpar comparação
            </button>
          )}
        </div>
      )}

      {isComparingStores ? (
        <div className="mt-3">
          <StoreComparisonTable categories={relevantCategories} stores={selectedStores} getCell={(categoryCode, storeCode) => getCell(String(categoryCode), String(storeCode))} />
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Valor mostrado na matriz">
              {(Object.keys(MODE_LABEL) as MatrixMode[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  aria-pressed={mode === option}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    mode === option ? 'bg-accent-solid text-on-accent' : 'bg-subtle text-ink-2 hover:bg-line'
                  }`}
                >
                  {MODE_LABEL[option]}
                </button>
              ))}
            </div>
            <MatrixLegend mode={mode} bounds={bounds} palette={palette} />
          </div>

          <div className="mt-3">
            <Matrix
              rowHeader="Categoria"
              rows={rows}
              columnGroups={columnGroups}
              getCellView={getCellView}
              onCellClick={handleCellClick}
            />
          </div>

          {selection && selectedCategory && (
            <CellDetail
              city={tabelaDisplayLabel(selection.columnKey)}
              category={selectedCategory.label}
              record={getCell(selection.rowKey, selection.columnKey) ?? null}
              onClose={() => setSelection(null)}
            />
          )}
        </>
      )}
    </div>
  )
}

function buildCellView(
  prefix: string,
  cell: DiscountRecord | undefined,
  mode: MatrixMode,
  bounds: MatrixBounds,
  palette: HeatmapPalette,
): MatrixCellView {
  if (!cell) return noDataView(`${prefix}: categoria ausente nos dois arquivos`)

  if (mode === 'presenca') {
    return {
      text: '✓',
      background: palette.present,
      color: readableTextColor(palette.present),
      description: `${prefix}: categoria presente`,
    }
  }

  const value = cellValue(cell, mode)
  if (value === null) return noDataView(`${prefix}: presente em só um dos arquivos`)

  const background =
    mode === 'gap'
      ? divergingColor(value, bounds.maxAbsGap, palette)
      : mode === 'fidelidade'
        ? sequentialColor(value, bounds.fidelityMin, bounds.fidelityMax, palette)
        : sequentialColor(value, bounds.limitMin, bounds.limitMax, palette)
  const formatted = mode === 'gap' ? formatPoints(value) : formatPercentage(value)

  return {
    text: formatCompactDecimal(value),
    background,
    color: readableTextColor(background),
    outline: cell.situation === 'inconsistencia' ? palette.diverging.negative : undefined,
    description: `${prefix}: ${MODE_LABEL[mode]} ${formatted}`,
  }
}

function cellValue(cell: DiscountRecord, mode: Exclude<MatrixMode, 'presenca'>): number | null {
  if (mode === 'fidelidade') return cell.fidelityPercentage
  return mode === 'limite' ? cell.limitPercentage : cell.gap
}

function noDataView(description: string): MatrixCellView {
  return { text: '—', background: ABSENT_CELL_COLOR, color: 'var(--muted)', description }
}

function MatrixLegend({
  mode,
  bounds,
  palette,
}: {
  mode: MatrixMode
  bounds: MatrixBounds
  palette: HeatmapPalette
}) {
  if (mode === 'presenca') {
    return <p className="text-xs text-muted">✓ presente · — ausente nos dois arquivos</p>
  }

  if (mode === 'gap') {
    const { negative, neutral, positive } = palette.diverging
    return (
      <div className="flex items-center gap-2 text-xs text-muted">
        <InconsistencyKey color={negative} />
        <span className="tabular-nums">-{formatDecimal(bounds.maxAbsGap, 0)}</span>
        <GradientBar stops={[negative, neutral, positive]} />
        <span className="tabular-nums">+{formatDecimal(bounds.maxAbsGap, 0)} p.p.</span>
        <span className="pl-2">— sem GAP</span>
      </div>
    )
  }

  const min = mode === 'fidelidade' ? bounds.fidelityMin : bounds.limitMin
  const max = mode === 'fidelidade' ? bounds.fidelityMax : bounds.limitMax
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      <InconsistencyKey color={palette.diverging.negative} />
      <span className="tabular-nums">{formatPercentage(min, 0)}</span>
      <GradientBar stops={palette.sequential} />
      <span className="tabular-nums">{formatPercentage(max, 0)}</span>
      <span className="pl-2">— sem dado</span>
    </div>
  )
}

function InconsistencyKey({ color }: { color: string }) {
  return (
    <span className="mr-3 flex items-center gap-1.5">
      <span className="size-3 rounded-sm" style={{ boxShadow: `inset 0 0 0 2px ${color}` }} aria-hidden="true" />
      Fidelidade acima do Limite
    </span>
  )
}

function GradientBar({ stops }: { stops: string[] }) {
  return <div className="h-3 w-28 rounded" style={{ background: `linear-gradient(to right, ${stops.join(', ')})` }} />
}

interface CellDetailProps {
  city: string
  category: string
  /** Null quando a categoria não existe para a cidade em nenhum dos arquivos. */
  record: DiscountRecord | null
  onClose: () => void
}

/** Fica preso ao pé da janela: a matriz é alta, e abaixo dela o detalhe abriria fora da tela. */
function CellDetail({ city, category, record, onClose }: CellDetailProps) {
  return (
    <div
      role="status"
      className="sticky bottom-4 z-30 mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg border border-line-strong bg-surface p-4 text-sm shadow-lg"
    >
      <div className="min-w-48 flex-1">
        <p className="font-semibold text-ink">{category}</p>
        <p className="text-xs text-muted">{city}</p>
      </div>

      {record ? (
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <DetailItem label="Fidelidade" value={formatPercentage(record.fidelityPercentage)} />
          <DetailItem label="Limite" value={formatPercentage(record.limitPercentage)} />
          <DetailItem label="GAP" value={formatPoints(record.gap)} />
          <DetailItem
            label="Situação"
            value={record.situation === 'sem_par' ? 'Só em um dos arquivos' : SITUATION_LABEL[record.situation]}
          />
        </dl>
      ) : (
        <p className="text-ink-2">Esta categoria não aparece para esta cidade em nenhum dos dois arquivos.</p>
      )}

      <button type="button" onClick={onClose} className="text-sm link">
        Fechar
      </button>
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  )
}

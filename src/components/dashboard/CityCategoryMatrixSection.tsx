import { useMemo, useState } from 'react'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { matrixKey } from '../../domain/buildCityCategoryMatrix'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import { percentile } from '../../domain/statistics'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord, GapSituation } from '../../domain/types'
import { ABSENT_CELL_COLOR, PRESENT_CELL_COLOR, divergingColor, sequentialColor } from './colorScale'
import { formatPercentage, formatPoints } from './format'
import { Matrix, type MatrixAxisItem } from './Matrix'
import { StoreComparisonTable } from './StoreComparisonTable'

type MatrixMode = 'fidelidade' | 'limite' | 'gap' | 'presenca'

const MODE_LABEL: Record<MatrixMode, string> = {
  fidelidade: 'Desconto Fidelidade',
  limite: 'Desconto Limite',
  gap: 'GAP de desconto',
  presenca: 'Presença da categoria',
}

const SITUATION_LABEL: Record<GapSituation, string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
}

interface CellSelection {
  city: string
  categoryDescription: string
  record: DiscountRecord | null
}

interface CityCategoryMatrixSectionProps {
  matrix: CityCategoryMatrix
  /** Cada loja da base oficial com a tabela resolvida — dirige o comparativo por loja específica. Vazio se a base de lojas (Configurações) ainda não foi carregada. */
  storeTabelas: StoreTabela[]
}

export function CityCategoryMatrixSection({ matrix, storeTabelas }: CityCategoryMatrixSectionProps) {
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

  const bounds = useMemo(() => {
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

  const rows: MatrixAxisItem[] = matrix.categories.map((category) => ({
    key: String(category.code),
    label: `${category.code} — ${category.description}`,
  }))

  // Colunas do heatmap — só usadas quando não está comparando lojas
  // específicas (nesse caso a StoreComparisonTable assume, ver abaixo).
  const columns: MatrixAxisItem[] = matrix.cities.map((city) => ({ key: city, label: tabelaDisplayLabel(city) }))

  function getCell(rowKey: string, columnKey: string): DiscountRecord | undefined {
    const tabela = isComparingStores ? (storeByCode.get(Number(columnKey))?.tabela ?? null) : columnKey
    if (tabela === null) return undefined
    return matrix.cellByKey.get(matrixKey(tabela, Number(rowKey)))
  }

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

  function cellColor(cell: DiscountRecord | undefined): string {
    if (mode === 'presenca') return cell ? PRESENT_CELL_COLOR : ABSENT_CELL_COLOR
    if (mode === 'fidelidade') return sequentialColor(cell?.fidelityPercentage ?? null, bounds.fidelityMin, bounds.fidelityMax)
    if (mode === 'limite') return sequentialColor(cell?.limitPercentage ?? null, bounds.limitMin, bounds.limitMax)
    return divergingColor(cell?.gap ?? null, bounds.maxAbsGap)
  }

  function cellTitle(row: MatrixAxisItem, column: MatrixAxisItem, cell: DiscountRecord | undefined): string {
    const prefix = `${column.label} — ${row.label}`
    if (!cell) return `${prefix}: categoria ausente`
    if (mode === 'fidelidade') return `${prefix}: Fidelidade ${formatPercentage(cell.fidelityPercentage)}`
    if (mode === 'limite') return `${prefix}: Limite ${formatPercentage(cell.limitPercentage)}`
    if (mode === 'presenca') return `${prefix}: categoria presente`
    return `${prefix}: GAP ${formatPoints(cell.gap)}`
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-800">Matriz Cidade × Categoria</h2>
      <p className="text-xs text-slate-500">
        {isComparingStores
          ? `${relevantCategories.length} categorias × ${selectedStoreCodes.length} loja(s) — só as categorias com dado para alguma delas.`
          : `${matrix.categories.length} categorias × ${matrix.cities.length} cidades. Passe o mouse sobre uma célula para ver o valor; clique para o detalhe completo.`}{' '}
        O filtro de Categoria se aplica aqui; Cidade/Loja e Situação não, pois a Matriz serve pra comparar — escolha
        lojas específicas abaixo se quiser um comparativo mais focado, com os números direto (sem precisar passar o
        mouse).
      </p>

      {storeTabelas.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-500">
            Comparar lojas específicas
            <select
              value=""
              onChange={(event) => {
                if (event.target.value) setSelectedStoreCodes((codes) => [...codes, Number(event.target.value)])
              }}
              className="min-w-[14rem] rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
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
                className="flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-3 pr-1.5 text-xs text-slate-700"
              >
                {store ? `${store.storeCode} — ${store.storeName}` : code}
                <button
                  type="button"
                  onClick={() => setSelectedStoreCodes((codes) => codes.filter((c) => c !== code))}
                  aria-label="Remover"
                  className="rounded-full px-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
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
              className="text-xs text-blue-600 hover:underline"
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
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(MODE_LABEL) as MatrixMode[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  mode === option ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {MODE_LABEL[option]}
              </button>
            ))}
          </div>

          <MatrixLegend mode={mode} bounds={bounds} />

          <div className="mt-3">
            <Matrix
              rows={rows}
              columns={columns}
              getCell={getCell}
              cellColor={cellColor}
              cellTitle={cellTitle}
              onCellClick={(row, column, cell) =>
                setSelection({ city: column.label, categoryDescription: row.label, record: cell ?? null })
              }
            />
          </div>

          {selection && <CellDetail selection={selection} onClose={() => setSelection(null)} />}
        </>
      )}
    </div>
  )
}

function MatrixLegend({
  mode,
  bounds,
}: {
  mode: MatrixMode
  bounds: { fidelityMin: number; fidelityMax: number; limitMin: number; limitMax: number; maxAbsGap: number }
}) {
  if (mode === 'presenca') {
    return (
      <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
        <LegendSwatch color={PRESENT_CELL_COLOR} label="Presente" />
        <LegendSwatch color={ABSENT_CELL_COLOR} label="Ausente" />
      </div>
    )
  }

  if (mode === 'gap') {
    return (
      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
        <span>-{bounds.maxAbsGap.toFixed(0)} p.p.</span>
        <GradientBar stops={['#e34948', '#f0efec', '#2a78d6']} />
        <span>+{bounds.maxAbsGap.toFixed(0)} p.p. ou mais</span>
      </div>
    )
  }

  const min = mode === 'fidelidade' ? bounds.fidelityMin : bounds.limitMin
  const max = mode === 'fidelidade' ? bounds.fidelityMax : bounds.limitMax
  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
      <span>{min.toFixed(0)}%</span>
      <GradientBar stops={['#cde2fb', '#0d366b']} />
      <span>{max.toFixed(0)}%</span>
    </div>
  )
}

function GradientBar({ stops }: { stops: string[] }) {
  return <div className="h-3 w-32 rounded" style={{ background: `linear-gradient(to right, ${stops.join(', ')})` }} />
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}

function CellDetail({ selection, onClose }: { selection: CellSelection; onClose: () => void }) {
  const { city, categoryDescription, record } = selection

  return (
    <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-slate-800">{categoryDescription}</p>
          <p className="text-xs text-slate-500">{city}</p>
        </div>
        <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-slate-600">
          Fechar
        </button>
      </div>

      {record ? (
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DetailItem label="Fidelidade" value={formatPercentage(record.fidelityPercentage)} />
          <DetailItem label="Limite" value={formatPercentage(record.limitPercentage)} />
          <DetailItem label="GAP" value={formatPoints(record.gap)} />
          <DetailItem
            label="Situação"
            value={record.situation === 'sem_par' ? 'Sem par' : SITUATION_LABEL[record.situation]}
          />
        </dl>
      ) : (
        <p className="mt-3 text-slate-600">
          Categoria ausente — não há registro desta categoria para {city} em nenhum dos dois arquivos.
        </p>
      )}
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800">{value}</dd>
    </div>
  )
}

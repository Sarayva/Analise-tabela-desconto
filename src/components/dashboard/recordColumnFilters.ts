import { classifyGapSituation } from '../../domain/classifyGapSituation'
import { resolveCorrectionStatus } from '../../domain/correctionProgress'
import { adjustmentKey, resolveAdjustedValues } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord, GapSituation } from '../../domain/types'
import { formatPercentage, formatPoints } from './format'

const SITUATION_LABEL: Record<GapSituation, string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
}

/** Situação do registro como aparece na Tabela detalhada, já contando o ajuste. */
export function describeRecordSituation(record: DiscountRecord, adjustment: Adjustment | undefined): string {
  switch (resolveCorrectionStatus(record, adjustment)) {
    case 'corrigida':
      return 'Corrigida'
    case 'criada_pelo_ajuste':
      return 'Criada pelo ajuste'
    case 'pendente': {
      const hasAdjustment = adjustment !== undefined && (adjustment.fidelity !== null || adjustment.limit !== null)
      return hasAdjustment ? 'Ainda inconsistente' : 'Inconsistência'
    }
    case 'sem_inconsistencia': {
      const { gap } = resolveAdjustedValues(record, adjustment)
      return gap === null ? 'Sem par' : SITUATION_LABEL[classifyGapSituation(gap)]
    }
  }
}

export type RecordColumn = keyof DiscountRecord

/** Valores escolhidos em cada coluna, como aparecem na tela. Coluna fora do objeto não filtra nada. */
export type RecordColumnFilters = Partial<Record<RecordColumn, ReadonlySet<string>>>

type Adjustments = Record<string, Adjustment>

export interface ColumnOption {
  label: string
  count: number
}

/** Fidelidade, Limite e GAP são os da planilha, como na ordenação: a linha não some no meio da digitação. */
function columnLabel(record: DiscountRecord, column: RecordColumn, adjustments: Adjustments): string {
  switch (column) {
    case 'city':
      return tabelaDisplayLabel(record.city)
    case 'categoryCode':
      return String(record.categoryCode)
    case 'categoryDescription':
      return record.categoryDescription
    case 'fidelityPercentage':
      return formatPercentage(record.fidelityPercentage)
    case 'limitPercentage':
      return formatPercentage(record.limitPercentage)
    case 'gap':
      return formatPoints(record.gap)
    case 'situation':
      return describeRecordSituation(record, adjustments[adjustmentKey(record.city, record.categoryCode)])
  }
}

/** Troca o filtro de uma coluna; `undefined` deixa a coluna sem filtro. */
export function setColumnFilter(
  filters: RecordColumnFilters,
  column: RecordColumn,
  selected: ReadonlySet<string> | undefined,
): RecordColumnFilters {
  const next = { ...filters }
  if (selected) next[column] = selected
  else delete next[column]
  return next
}

export function matchesColumnFilters(
  record: DiscountRecord,
  filters: RecordColumnFilters,
  adjustments: Adjustments,
): boolean {
  return (Object.entries(filters) as [RecordColumn, ReadonlySet<string>][]).every(([column, labels]) =>
    labels.has(columnLabel(record, column, adjustments)),
  )
}

/** Valores que existem na coluna, com a quantidade de registros: números do menor para o maior, textos em ordem alfabética. */
export function listColumnOptions(
  records: DiscountRecord[],
  column: RecordColumn,
  adjustments: Adjustments,
): ColumnOption[] {
  const options = new Map<string, { count: number; value: DiscountRecord[RecordColumn] }>()
  for (const record of records) {
    const label = columnLabel(record, column, adjustments)
    const option = options.get(label)
    if (option) option.count += 1
    else options.set(label, { count: 1, value: record[column] })
  }

  return Array.from(options, ([label, { count, value }]) => ({ label, count, value }))
    .sort((a, b) => {
      // Sem valor ("—") fica no fim, depois dos números.
      if (a.value === null || b.value === null) return Number(a.value === null) - Number(b.value === null)
      return typeof a.value === 'number' && typeof b.value === 'number'
        ? a.value - b.value
        : a.label.localeCompare(b.label, 'pt-BR')
    })
    .map(({ label, count }) => ({ label, count }))
}

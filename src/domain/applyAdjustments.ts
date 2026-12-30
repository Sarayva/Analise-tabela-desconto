import { buildAddedRecords, findAddedKeys } from './addedRecords'
import { buildDiscountRecords } from './buildDiscountRecords'
import { adjustmentKey, resolveAdjustedValues } from './resolveAdjustedValues'
import type { Adjustment, DiscountRecord } from './types'

/** Um registro que o ajuste mudou. Na categoria criada por ajuste, os dois lados de `before` são `null`. */
export interface RecordChange {
  before: DiscountRecord
  after: DiscountRecord
}

export interface AdjustedRecords {
  /** Os registros com os valores em vigor, mais as categorias criadas por ajuste. */
  records: DiscountRecord[]
  /** Os registros com valor diferente do que está na planilha enviada. */
  changes: RecordChange[]
}

/** A planilha como ficará depois de exportada: cada registro com o ajuste no lugar do valor original, e o GAP e a situação refeitos. */
export function applyAdjustments(records: DiscountRecord[], adjustments: Record<string, Adjustment>): AdjustedRecords {
  const changes: RecordChange[] = []
  const addedRecords = buildAddedRecords(records, findAddedKeys(records, adjustments))

  const adjustedRecords = [...records, ...addedRecords].map((record) => {
    const { city, categoryCode, categoryDescription, fidelityPercentage, limitPercentage } = record
    const { fidelity, limit } = resolveAdjustedValues(record, adjustments[adjustmentKey(city, categoryCode)])
    if (fidelity === fidelityPercentage && limit === limitPercentage) return record

    const [adjusted] = buildDiscountRecords([
      { city, categoryCode, categoryDescription, fidelityPercentage: fidelity, limitPercentage: limit },
    ])
    changes.push({ before: record, after: adjusted })
    return adjusted
  })

  return { records: adjustedRecords, changes }
}

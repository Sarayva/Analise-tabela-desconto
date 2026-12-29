import { adjustmentKey } from './resolveAdjustedValues'
import type { Adjustment, DiscountRecord } from './types'

/**
 * Descarta os ajustes que a planilha já traz, como quando a planilha
 * exportada com as correções é enviada de volta. Se ficassem, continuariam
 * valendo por cima do valor novo quando a planilha mudasse outra vez.
 */
export function removeAppliedAdjustments(
  adjustments: Record<string, Adjustment>,
  records: DiscountRecord[],
): Record<string, Adjustment> {
  const recordByKey = new Map(records.map((record) => [adjustmentKey(record.city, record.categoryCode), record]))
  const remaining: Record<string, Adjustment> = {}

  for (const [key, adjustment] of Object.entries(adjustments)) {
    const record = recordByKey.get(key)
    const fidelity = adjustment.fidelity === record?.fidelityPercentage ? null : adjustment.fidelity
    const limit = adjustment.limit === record?.limitPercentage ? null : adjustment.limit
    if (fidelity !== null || limit !== null) remaining[key] = { fidelity, limit }
  }

  return remaining
}

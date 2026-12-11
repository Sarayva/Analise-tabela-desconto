import { formatDateTime } from '../../domain/formatDateTime'
import type { Adjustment, AdjustmentOrigin } from '../../domain/types'

export const ADJUSTMENT_ORIGIN_LABEL: Record<AdjustmentOrigin, string> = {
  individual: 'individual',
  em_massa: 'em massa',
}

/** Texto de "quem ajustou, quando e como" — ajustes salvos antes do registro de autoria não têm esses dados. */
export function formatAdjustmentAuthorship(adjustment: Adjustment): string {
  if (!adjustment.updatedBy || !adjustment.updatedAt) return 'Sem registro de autoria (anterior a esta versão)'
  const origin = adjustment.origin ? ` · ${ADJUSTMENT_ORIGIN_LABEL[adjustment.origin]}` : ''
  return `Ajustado por ${adjustment.updatedBy} em ${formatDateTime(adjustment.updatedAt)}${origin}`
}

import { useMemo } from 'react'
import { type AdjustedRecords, applyAdjustments } from '../domain/applyAdjustments'
import type { DiscountRecord } from '../domain/types'
import { useAdjustmentsStore } from './useAdjustmentsStore'

/**
 * Os registros já com os ajustes, para as telas de análise. Desligado em
 * Corrigir, que mostra o valor antigo ao lado do novo: assim, digitar um valor
 * lá não refaz a análise inteira a cada tecla.
 */
export function useAdjustedRecords(records: DiscountRecord[], isEnabled: boolean): AdjustedRecords {
  const adjustments = useAdjustmentsStore((state) => (isEnabled ? state.adjustments : null))
  return useMemo(
    () => (adjustments ? applyAdjustments(records, adjustments) : { records, changes: [] }),
    [records, adjustments],
  )
}

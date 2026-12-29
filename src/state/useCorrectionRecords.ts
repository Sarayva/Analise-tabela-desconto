import { useMemo } from 'react'
import { buildAddedRecords, findAddedKeys } from '../domain/addedRecords'
import type { DiscountRecord } from '../domain/types'
import { useAdjustmentsStore } from './useAdjustmentsStore'

/**
 * Os registros da planilha mais as categorias criadas por ajuste, que só
 * existem na tela Corrigir. A lista só muda quando uma categoria entra ou sai,
 * e não a cada valor digitado: a Tabela detalhada volta à primeira página
 * quando recebe uma lista nova.
 */
export function useCorrectionRecords(records: DiscountRecord[]): DiscountRecord[] {
  const addedKeys = useAdjustmentsStore((state) => findAddedKeys(records, state.adjustments).join('\n'))
  return useMemo(
    () => (addedKeys === '' ? records : [...records, ...buildAddedRecords(records, addedKeys.split('\n'))]),
    [records, addedKeys],
  )
}

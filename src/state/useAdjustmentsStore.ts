import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { removeAppliedAdjustments } from '../domain/removeAppliedAdjustments'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import type { Adjustment, DiscountRecord } from '../domain/types'

interface AdjustmentsState {
  /** Ajustes de Fidelidade/Limite por Cidade + Categoria, chaveados por `adjustmentKey`. */
  adjustments: Record<string, Adjustment>
  setFidelityAdjustment: (city: string, categoryCode: number, value: number | null) => void
  setLimitAdjustment: (city: string, categoryCode: number, value: number | null) => void
  clearAdjustment: (city: string, categoryCode: number) => void
  /** Grava vários ajustes de uma vez, chaveados por `adjustmentKey`; `null` remove o ajuste. */
  saveAdjustments: (changes: Record<string, Adjustment | null>) => void
  /** Descarta os ajustes que a planilha recém-enviada já traz. */
  discardApplied: (records: DiscountRecord[]) => void
}

/**
 * Ajustes manuais de desconto (Fidelidade/Limite) feitos na Tabela
 * detalhada — não alteram a planilha original nem os registros
 * calculados, só uma camada aplicada na exportação e na própria tela.
 * Persistidos em localStorage para não se perder ao recarregar a página.
 */
export const useAdjustmentsStore = create<AdjustmentsState>()(
  persist(
    (set) => ({
      adjustments: {},
      setFidelityAdjustment: (city, categoryCode, value) =>
        set((state) => {
          const key = adjustmentKey(city, categoryCode)
          const current = state.adjustments[key] ?? { fidelity: null, limit: null }
          return { adjustments: { ...state.adjustments, [key]: { ...current, fidelity: value } } }
        }),
      setLimitAdjustment: (city, categoryCode, value) =>
        set((state) => {
          const key = adjustmentKey(city, categoryCode)
          const current = state.adjustments[key] ?? { fidelity: null, limit: null }
          return { adjustments: { ...state.adjustments, [key]: { ...current, limit: value } } }
        }),
      clearAdjustment: (city, categoryCode) =>
        set((state) => {
          const key = adjustmentKey(city, categoryCode)
          const next = { ...state.adjustments }
          delete next[key]
          return { adjustments: next }
        }),
      saveAdjustments: (changes) =>
        set((state) => {
          const next = { ...state.adjustments }
          for (const [key, adjustment] of Object.entries(changes)) {
            if (adjustment === null) delete next[key]
            else next[key] = adjustment
          }
          return { adjustments: next }
        }),
      discardApplied: (records) =>
        set((state) => ({ adjustments: removeAppliedAdjustments(state.adjustments, records) })),
    }),
    { name: 'discount-analyzer-adjustments' },
  ),
)

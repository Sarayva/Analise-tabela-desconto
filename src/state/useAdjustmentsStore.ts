import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import type { Adjustment } from '../domain/types'

interface AdjustmentsState {
  /** Ajustes de Fidelidade/Limite por Cidade + Categoria, chaveados por `adjustmentKey`. */
  adjustments: Record<string, Adjustment>
  setFidelityAdjustment: (city: string, categoryCode: number, value: number | null) => void
  setLimitAdjustment: (city: string, categoryCode: number, value: number | null) => void
  clearAdjustment: (city: string, categoryCode: number) => void
}

/**
 * Ajustes manuais de desconto (Fidelidade/Limite) feitos na Tabela
 * detalhada — não alteram os arquivos originais nem os registros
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
    }),
    { name: 'discount-analyzer-adjustments' },
  ),
)

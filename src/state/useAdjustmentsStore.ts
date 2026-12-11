import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { HISTORY_MAX_EVENTS, HISTORY_MERGE_WINDOW_MS, HISTORY_WARNING_RATIO } from '../config/adjustmentHistory'
import { appendHistoryEvent, assessHistoryCapacity, type HistoryCapacity } from '../domain/adjustmentHistory'
import type { BulkAdjustmentEntry } from '../domain/computeBulkAdjustment'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import type {
  Adjustment,
  AdjustmentHistoryEvent,
  AdjustmentValues,
  HistoryArchive,
} from '../domain/types'

interface AdjustmentsState {
  /** Ajustes de Fidelidade/Limite por Cidade + Categoria, chaveados por `adjustmentKey`. */
  adjustments: Record<string, Adjustment>
  /** Toda alteração e remoção de ajuste, da mais antiga para a mais recente. */
  history: AdjustmentHistoryEvent[]
  /** Última vez em que o histórico foi exportado e esvaziado — o que veio antes está só no arquivo exportado. */
  lastArchive: HistoryArchive | null
  setFidelityAdjustment: (city: string, categoryCode: number, value: number | null, author: string) => void
  setLimitAdjustment: (city: string, categoryCode: number, value: number | null, author: string) => void
  /** Grava o resultado de um ajuste em massa de uma vez — todas as categorias ficam com a mesma data/hora. */
  applyBulkAdjustments: (tabela: string, entries: BulkAdjustmentEntry[], author: string) => void
  clearAdjustment: (city: string, categoryCode: number, author: string) => void
  /** Esvazia o histórico. Só deve ser chamado depois de o histórico ter sido exportado. */
  archiveHistory: (author: string) => void
}

type AdjustmentsData = Pick<AdjustmentsState, 'adjustments' | 'history'>

const NO_ADJUSTMENT: AdjustmentValues = { fidelity: null, limit: null }

function valuesOf(adjustment: Adjustment | undefined): AdjustmentValues {
  return adjustment ? { fidelity: adjustment.fidelity, limit: adjustment.limit } : NO_ADJUSTMENT
}

function withIndividualChange(
  state: AdjustmentsData,
  city: string,
  categoryCode: number,
  change: Partial<AdjustmentValues>,
  author: string,
): AdjustmentsData {
  const by = author.trim()
  if (by === '') return state

  const key = adjustmentKey(city, categoryCode)
  const before = valuesOf(state.adjustments[key])
  const after = { ...before, ...change }
  const at = new Date().toISOString()

  const history = appendHistoryEvent(
    state.history,
    { at, by, action: 'ajuste_individual', tabela: city, categoryCode, before, after },
    HISTORY_MERGE_WINDOW_MS,
  )
  if (history.length > HISTORY_MAX_EVENTS) return state

  return {
    adjustments: { ...state.adjustments, [key]: { ...after, updatedBy: by, updatedAt: at, origin: 'individual' } },
    history,
  }
}

/**
 * Ajustes manuais de desconto (Fidelidade/Limite) feitos na Tabela
 * detalhada ou no Ajuste em massa — não alteram os arquivos originais nem
 * os registros calculados, só uma camada aplicada na exportação e na
 * própria tela. Persistidos em localStorage para não se perder ao
 * recarregar a página.
 *
 * Toda alteração é gravada com autor, data/hora e origem, e entra no
 * histórico. Duas situações fazem uma alteração ser recusada — as telas
 * bloqueiam a edição antes; aqui é só a garantia de que nada entra por
 * outro caminho:
 * - sem autor informado (nenhum ajuste anônimo);
 * - histórico cheio (nenhuma alteração fica sem registro, e nenhum evento
 *   antigo é descartado em silêncio).
 */
export const useAdjustmentsStore = create<AdjustmentsState>()(
  persist(
    (set) => ({
      adjustments: {},
      history: [],
      lastArchive: null,
      setFidelityAdjustment: (city, categoryCode, value, author) =>
        set((state) => withIndividualChange(state, city, categoryCode, { fidelity: value }, author)),
      setLimitAdjustment: (city, categoryCode, value, author) =>
        set((state) => withIndividualChange(state, city, categoryCode, { limit: value }, author)),
      applyBulkAdjustments: (tabela, entries, author) =>
        set((state) => {
          const by = author.trim()
          if (by === '') return state

          const at = new Date().toISOString()
          const adjustments = { ...state.adjustments }
          let history = state.history

          for (const entry of entries) {
            const key = adjustmentKey(tabela, entry.categoryCode)
            const after = { fidelity: entry.fidelity, limit: entry.limit }
            history = appendHistoryEvent(
              history,
              {
                at,
                by,
                action: 'ajuste_em_massa',
                tabela,
                categoryCode: entry.categoryCode,
                before: valuesOf(adjustments[key]),
                after,
              },
              HISTORY_MERGE_WINDOW_MS,
            )
            adjustments[key] = { ...after, updatedBy: by, updatedAt: at, origin: 'em_massa' }
          }

          // O lote entra inteiro ou não entra: aplicar só uma parte deixaria a tabela com GAPs misturados.
          if (history.length > HISTORY_MAX_EVENTS) return state
          return { adjustments, history }
        }),
      clearAdjustment: (city, categoryCode, author) =>
        set((state) => {
          const by = author.trim()
          const key = adjustmentKey(city, categoryCode)
          const current = state.adjustments[key]
          if (by === '' || current === undefined) return state

          const history = appendHistoryEvent(
            state.history,
            {
              at: new Date().toISOString(),
              by,
              action: 'remocao',
              tabela: city,
              categoryCode,
              before: valuesOf(current),
              after: NO_ADJUSTMENT,
            },
            HISTORY_MERGE_WINDOW_MS,
          )
          if (history.length > HISTORY_MAX_EVENTS) return state

          const adjustments = { ...state.adjustments }
          delete adjustments[key]
          return { adjustments, history }
        }),
      archiveHistory: (author) =>
        set((state) => {
          const by = author.trim()
          if (by === '' || state.history.length === 0) return state
          return {
            history: [],
            lastArchive: { at: new Date().toISOString(), by, eventCount: state.history.length },
          }
        }),
    }),
    { name: 'discount-analyzer-adjustments' },
  ),
)

/** Ocupação do histórico em relação ao limite — usada para avisar e bloquear ajustes nas telas. */
export function useHistoryCapacity(): HistoryCapacity {
  const count = useAdjustmentsStore((state) => state.history.length)
  return assessHistoryCapacity(count, HISTORY_MAX_EVENTS, HISTORY_WARNING_RATIO)
}

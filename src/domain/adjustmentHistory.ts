import type { AdjustmentHistoryAction, AdjustmentHistoryEvent, AdjustmentValues } from './types'

export const ADJUSTMENT_ACTION_LABEL: Record<AdjustmentHistoryAction, string> = {
  ajuste_individual: 'Ajuste individual',
  ajuste_em_massa: 'Ajuste em massa',
  remocao: 'Remoção',
}

export function sameAdjustmentValues(a: AdjustmentValues, b: AdjustmentValues): boolean {
  return a.fidelity === b.fidelity && a.limit === b.limit
}

/**
 * Acrescenta um evento ao histórico, sem alterar a lista recebida.
 *
 * - Evento que não muda nada (antes = depois) não é registrado.
 * - Ajustes individuais seguidos do mesmo autor na mesma Cidade + Categoria,
 *   dentro de `mergeWindowMs`, viram um único evento: mantém o "antes" do
 *   primeiro e o "depois" do último. Se o resultado final voltar ao valor
 *   inicial (digitou e apagou), o evento some.
 */
export function appendHistoryEvent(
  history: AdjustmentHistoryEvent[],
  event: AdjustmentHistoryEvent,
  mergeWindowMs: number,
): AdjustmentHistoryEvent[] {
  if (sameAdjustmentValues(event.before, event.after)) return history

  const last = history.at(-1)
  if (last === undefined || !canMerge(last, event, mergeWindowMs)) return [...history, event]

  const merged: AdjustmentHistoryEvent = { ...last, at: event.at, after: event.after }
  const withoutLast = history.slice(0, -1)
  return sameAdjustmentValues(merged.before, merged.after) ? withoutLast : [...withoutLast, merged]
}

function canMerge(last: AdjustmentHistoryEvent, event: AdjustmentHistoryEvent, mergeWindowMs: number): boolean {
  return (
    last.action === 'ajuste_individual' &&
    event.action === 'ajuste_individual' &&
    last.by === event.by &&
    last.tabela === event.tabela &&
    last.categoryCode === event.categoryCode &&
    Date.parse(event.at) - Date.parse(last.at) <= mergeWindowMs
  )
}

export type HistoryCapacityStatus = 'ok' | 'proximo_do_limite' | 'cheio'

export interface HistoryCapacity {
  status: HistoryCapacityStatus
  count: number
  max: number
  /** Quantos eventos ainda cabem antes de os ajustes serem bloqueados. */
  remaining: number
}

export function assessHistoryCapacity(count: number, max: number, warningRatio: number): HistoryCapacity {
  const remaining = Math.max(0, max - count)
  const status: HistoryCapacityStatus =
    remaining === 0 ? 'cheio' : count >= max * warningRatio ? 'proximo_do_limite' : 'ok'
  return { status, count, max, remaining }
}

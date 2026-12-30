import type { Adjustment, DiscountRecord } from './types'

/** Chave usada para guardar/consultar o ajuste de uma Cidade + Categoria. */
export function adjustmentKey(city: string, categoryCode: number): string {
  return `${city}::${categoryCode}`
}

export interface AdjustedValues {
  fidelity: number | null
  limit: number | null
  gap: number | null
}

/**
 * Aplica um ajuste manual (Fidelidade/Limite) sobre um registro, recalculando
 * o GAP com os valores efetivos — o ajuste nunca muda o registro original,
 * só decide qual valor usar na exibição/exportação (o ajustado, quando
 * existe; senão o original).
 */
export function resolveAdjustedValues(record: DiscountRecord, adjustment: Adjustment | undefined): AdjustedValues {
  const fidelity = adjustment?.fidelity ?? record.fidelityPercentage
  const limit = adjustment?.limit ?? record.limitPercentage
  const gap = fidelity !== null && limit !== null ? limit - fidelity : null
  return { fidelity, limit, gap }
}

/**
 * Ajuste que troca a Fidelidade pelo Limite, para quando os dois foram
 * digitados um no lugar do outro. Parte dos valores em vigor, já com o ajuste
 * atual. Devolve `null` quando a troca volta aos valores da planilha.
 */
export function invertAdjustedValues(record: DiscountRecord, adjustment: Adjustment | undefined): Adjustment | null {
  const current = resolveAdjustedValues(record, adjustment)
  const fidelity = current.limit === record.fidelityPercentage ? null : current.limit
  const limit = current.fidelity === record.limitPercentage ? null : current.fidelity
  return fidelity === null && limit === null ? null : { fidelity, limit }
}

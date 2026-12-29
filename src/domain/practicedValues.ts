import { adjustmentKey, resolveAdjustedValues } from './resolveAdjustedValues'
import { compareTabelas } from './tabelaDisplayLabel'
import type { Adjustment, DiscountRecord } from './types'

export interface PracticedValue {
  tabela: string
  fidelity: number | null
  limit: number | null
}

export interface MostCommonValue {
  fidelity: number | null
  limit: number | null
  tabelaCount: number
}

/** O que cada tabela pratica numa categoria, já com os ajustes. Serve de referência para preencher as que não têm. */
export function listPracticedValues(
  records: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
  categoryCode: number,
): PracticedValue[] {
  return records
    .filter((record) => record.categoryCode === categoryCode)
    .map((record) => {
      const { fidelity, limit } = resolveAdjustedValues(record, adjustments[adjustmentKey(record.city, categoryCode)])
      return { tabela: record.city, fidelity, limit }
    })
    .filter(({ fidelity, limit }) => fidelity !== null || limit !== null)
    .sort((a, b) => compareTabelas(a.tabela, b.tabela))
}

/**
 * O par Fidelidade e Limite que mais se repete. `null` quando nenhum se repete
 * ou quando há empate: aí não existe um "mais comum" para sugerir.
 */
export function findMostCommonValue(values: PracticedValue[]): MostCommonValue | null {
  const groups = new Map<string, MostCommonValue>()
  for (const { fidelity, limit } of values) {
    const key = `${fidelity}|${limit}`
    const group = groups.get(key) ?? { fidelity, limit, tabelaCount: 0 }
    group.tabelaCount += 1
    groups.set(key, group)
  }

  const [first, second] = Array.from(groups.values()).sort((a, b) => b.tabelaCount - a.tabelaCount)
  if (!first || first.tabelaCount < 2 || first.tabelaCount === second?.tabelaCount) return null
  return first
}

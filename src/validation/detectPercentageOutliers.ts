import type { DiscountEntry } from '../domain/types'

export type PercentageOutlierReason = 'negativo' | 'acima_de_100'

export interface PercentageOutlier {
  city: string
  categoryCode: number
  categoryDescription: string
  percentage: number
  reason: PercentageOutlierReason
}

/** Por que um percentual está fora da faixa plausível, ou `null` se está dentro dela. */
export function classifyPercentageOutlier(percentage: number): PercentageOutlierReason | null {
  if (percentage < 0) return 'negativo'
  if (percentage > 100) return 'acima_de_100'
  return null
}

/**
 * Sinaliza percentuais fora da faixa plausível (negativo ou acima de 100%).
 * Não corrige nem descarta o valor — apenas reporta para o usuário decidir.
 */
export function detectPercentageOutliers(entries: DiscountEntry[]): PercentageOutlier[] {
  const outliers: PercentageOutlier[] = []

  for (const entry of entries) {
    const reason = classifyPercentageOutlier(entry.percentage)

    if (reason) {
      outliers.push({
        city: entry.city,
        categoryCode: entry.categoryCode,
        categoryDescription: entry.categoryDescription,
        percentage: entry.percentage,
        reason,
      })
    }
  }

  return outliers
}

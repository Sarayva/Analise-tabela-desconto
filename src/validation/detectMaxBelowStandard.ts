import type { DiscountEntry } from '../domain/types'

/**
 * Linhas em que o "% Desc. máx." é menor que o "% Desc. padrão". Não muda o
 * GAP, mas quase sempre é erro de digitação na planilha.
 */
export function detectMaxBelowStandard(entries: DiscountEntry[]): (DiscountEntry & { maxPercentage: number })[] {
  return entries.filter(
    (entry): entry is DiscountEntry & { maxPercentage: number } =>
      typeof entry.maxPercentage === 'number' && entry.maxPercentage < entry.percentage,
  )
}

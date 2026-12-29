import { adjustmentKey } from './resolveAdjustedValues'
import type { Adjustment, DiscountRecord } from './types'

/**
 * Chaves dos ajustes que criam uma categoria: a tabela não a tem em nenhuma
 * das abas, mas ela existe em outra tabela da planilha. Um ajuste de categoria
 * ou tabela que a planilha não conhece fica de fora.
 */
export function findAddedKeys(records: DiscountRecord[], adjustments: Record<string, Adjustment>): string[] {
  const existingKeys = new Set<string>()
  const tabelas = new Set<string>()
  const codes = new Set<number>()
  for (const { city, categoryCode } of records) {
    existingKeys.add(adjustmentKey(city, categoryCode))
    tabelas.add(city)
    codes.add(categoryCode)
  }

  return Object.entries(adjustments)
    .filter(([key, { fidelity, limit }]) => {
      if (existingKeys.has(key) || (fidelity === null && limit === null)) return false
      const { tabela, categoryCode } = splitKey(key)
      return tabelas.has(tabela) && codes.has(categoryCode)
    })
    .map(([key]) => key)
}

/** Um registro para cada categoria criada por ajuste, sem valor original dos dois lados: na planilha enviada ela não existe. */
export function buildAddedRecords(records: DiscountRecord[], addedKeys: string[]): DiscountRecord[] {
  const descriptionByCode = new Map(records.map((record) => [record.categoryCode, record.categoryDescription]))
  return addedKeys.map((key) => {
    const { tabela, categoryCode } = splitKey(key)
    return {
      city: tabela,
      categoryCode,
      categoryDescription: descriptionByCode.get(categoryCode) ?? '',
      fidelityPercentage: null,
      limitPercentage: null,
      gap: null,
      situation: 'sem_par',
    }
  })
}

function splitKey(key: string): { tabela: string; categoryCode: number } {
  const separator = key.lastIndexOf('::')
  return { tabela: key.slice(0, separator), categoryCode: Number(key.slice(separator + 2)) }
}

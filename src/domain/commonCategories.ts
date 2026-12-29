import { isMatchedRecord, type DiscountRecord } from './types'

/**
 * Categorias que todas as tabelas têm, com Fidelidade e Limite. Só nelas a
 * média de uma tabela se compara com a de outra: quem não tem as categorias de
 * desconto baixo ficaria com a média mais alta sem dar mais desconto.
 */
export function findCommonCategories(records: DiscountRecord[]): Set<number> {
  const tabelaCount = new Set(records.map((record) => record.city)).size
  const tabelasByCode = new Map<number, Set<string>>()
  for (const { categoryCode, city } of records.filter(isMatchedRecord)) {
    const tabelas = tabelasByCode.get(categoryCode) ?? new Set()
    tabelas.add(city)
    tabelasByCode.set(categoryCode, tabelas)
  }
  return new Set(
    Array.from(tabelasByCode)
      .filter(([, tabelas]) => tabelas.size === tabelaCount)
      .map(([code]) => code),
  )
}

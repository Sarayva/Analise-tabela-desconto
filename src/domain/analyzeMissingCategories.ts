import { adjustmentKey, resolveAdjustedValues } from './resolveAdjustedValues'
import { compareTabelas } from './tabelaDisplayLabel'
import type { Adjustment, DiscountRecord } from './types'

/** Em quais tabelas uma categoria existe e em quais falta, numa das abas de desconto. */
export interface CategoryPresence {
  presentIn: string[]
  missingIn: string[]
}

export interface IncompleteCategory {
  code: number
  description: string
  fidelity: CategoryPresence
  limit: CategoryPresence
}

export interface TabelaAbsence {
  tabela: string
  missingInFidelity: number
  missingInLimit: number
}

export interface MissingCategoryAnalysis {
  totalCategories: number
  /** Categorias que faltam em ao menos uma tabela, da que falta em mais lugares para a que falta em menos. */
  incompleteCategories: IncompleteCategory[]
  /** Todas as tabelas, da que tem mais categorias faltando para a que tem menos. */
  byTabela: TabelaAbsence[]
}

/**
 * Toda tabela deve ter as mesmas categorias, na Fidelidade e no Limite. Aponta
 * onde isso não acontece, contando cada aba em separado: uma categoria só na
 * Fidelidade ainda falta no Limite. Um valor preenchido por ajuste conta como
 * presente, porque vai para a planilha exportada.
 */
export function analyzeMissingCategories(
  records: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
): MissingCategoryAnalysis {
  const tabelas = Array.from(new Set(records.map((record) => record.city))).sort(compareTabelas)
  const categories = new Map<number, { description: string; fidelityIn: Set<string>; limitIn: Set<string> }>()

  for (const record of records) {
    let category = categories.get(record.categoryCode)
    if (!category) {
      category = { description: record.categoryDescription, fidelityIn: new Set(), limitIn: new Set() }
      categories.set(record.categoryCode, category)
    }
    const { fidelity, limit } = resolveAdjustedValues(
      record,
      adjustments[adjustmentKey(record.city, record.categoryCode)],
    )
    if (fidelity !== null) category.fidelityIn.add(record.city)
    if (limit !== null) category.limitIn.add(record.city)
  }

  const incompleteCategories = Array.from(categories, ([code, { description, fidelityIn, limitIn }]) => ({
    code,
    description,
    fidelity: splitByPresence(tabelas, fidelityIn),
    limit: splitByPresence(tabelas, limitIn),
  }))
    .filter((category) => countAbsences(category) > 0)
    .sort((a, b) => countAbsences(b) - countAbsences(a) || a.code - b.code)

  const byTabela = tabelas
    .map((tabela) => ({
      tabela,
      missingInFidelity: incompleteCategories.filter(({ fidelity }) => fidelity.missingIn.includes(tabela)).length,
      missingInLimit: incompleteCategories.filter(({ limit }) => limit.missingIn.includes(tabela)).length,
    }))
    .sort((a, b) => b.missingInFidelity + b.missingInLimit - (a.missingInFidelity + a.missingInLimit))

  return { totalCategories: categories.size, incompleteCategories, byTabela }
}

function splitByPresence(tabelas: string[], presentIn: Set<string>): CategoryPresence {
  return {
    presentIn: tabelas.filter((tabela) => presentIn.has(tabela)),
    missingIn: tabelas.filter((tabela) => !presentIn.has(tabela)),
  }
}

function countAbsences({ fidelity, limit }: IncompleteCategory): number {
  return fidelity.missingIn.length + limit.missingIn.length
}

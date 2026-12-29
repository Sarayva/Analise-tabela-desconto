import type { ParsedPlanilha } from '../data/parsePlanilha'
import { joinDiscountEntries } from '../domain/joinDiscountEntries'
import type { DiscountEntry, EntryPair } from '../domain/types'
import { detectDuplicateEntries, type DuplicateEntry } from './detectDuplicateEntries'
import { detectMaxBelowStandard } from './detectMaxBelowStandard'
import { detectPercentageOutliers, type PercentageOutlier } from './detectPercentageOutliers'
import { findTabelaProblems, type TabelaProblems } from './findTabelaProblems'

export interface DataQualityReport {
  totalCities: number
  totalCategories: number
  totalCombinations: number
  /** Todas as combinações Cidade + Categoria (a união das duas abas), para a etapa de processamento consumir. */
  allPairs: EntryPair[]
  matchedCombinations: EntryPair[]
  onlyInFidelity: EntryPair[]
  onlyInLimit: EntryPair[]
  duplicatesInFidelity: DuplicateEntry[]
  duplicatesInLimit: DuplicateEntry[]
  skippedRowsInDiscounts: number
  skippedRowsInStores: number
  percentageOutliers: PercentageOutlier[]
  maxBelowStandard: (DiscountEntry & { maxPercentage: number })[]
  tabelaProblems: TabelaProblems
  repeatedStoreCodes: number[]
}

/**
 * Camada de validação: cruza as abas da planilha e produz um diagnóstico de
 * qualidade dos dados. Não calcula GAP nem classifica inconsistências de
 * negócio — isso é responsabilidade da etapa de processamento, que consome
 * `allPairs`.
 */
export function buildDataQualityReport(planilha: ParsedPlanilha): DataQualityReport {
  const { entries, skippedRows } = planilha
  const pairs = joinDiscountEntries(entries.fidelidade, entries.limite)

  return {
    totalCities: new Set(pairs.map((pair) => pair.city)).size,
    totalCategories: new Set(pairs.map((pair) => pair.categoryCode)).size,
    totalCombinations: pairs.length,
    allPairs: pairs,
    matchedCombinations: pairs.filter((pair) => pair.fidelityPercentage !== null && pair.limitPercentage !== null),
    onlyInFidelity: pairs.filter((pair) => pair.fidelityPercentage !== null && pair.limitPercentage === null),
    onlyInLimit: pairs.filter((pair) => pair.fidelityPercentage === null && pair.limitPercentage !== null),
    duplicatesInFidelity: detectDuplicateEntries(entries.fidelidade),
    duplicatesInLimit: detectDuplicateEntries(entries.limite),
    skippedRowsInDiscounts: skippedRows.fidelidade + skippedRows.limite,
    skippedRowsInStores: skippedRows.lojas,
    percentageOutliers: [...detectPercentageOutliers(entries.fidelidade), ...detectPercentageOutliers(entries.limite)],
    maxBelowStandard: detectMaxBelowStandard(entries.fidelidade),
    tabelaProblems: findTabelaProblems(planilha.tabelas, planilha.stores),
    repeatedStoreCodes: planilha.repeatedStoreCodes,
  }
}

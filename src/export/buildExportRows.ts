import { adjustmentKey, resolveAdjustedValues } from '../domain/resolveAdjustedValues'
import type { CategorySummary } from '../domain/summarizeByCategory'
import type { CitySummary } from '../domain/summarizeByCity'
import { tabelaDisplayLabel } from '../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord, GapSituation } from '../domain/types'

const SITUATION_LABEL: Record<GapSituation | 'sem_par', string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
  sem_par: 'Sem par',
}

/** Achata os registros para linhas de planilha, com cabeçalhos de negócio (não os nomes internos dos campos). */
export function buildRecordRows(records: DiscountRecord[]): Record<string, unknown>[] {
  return records.map((record) => ({
    Cidade: tabelaDisplayLabel(record.city),
    Código: record.categoryCode,
    Categoria: record.categoryDescription,
    'Desconto Fidelidade (%)': record.fidelityPercentage,
    'Desconto Limite (%)': record.limitPercentage,
    'GAP (p.p.)': record.gap,
    Situação: SITUATION_LABEL[record.situation],
  }))
}

export function buildCityRankingRows(cities: CitySummary[]): Record<string, unknown>[] {
  return cities.map((city) => ({
    Cidade: tabelaDisplayLabel(city.city),
    'Fidelidade média (%)': city.averageFidelity,
    'Limite médio (%)': city.averageLimit,
    'GAP médio (p.p.)': city.averageGap,
    Categorias: city.categoryCount,
    'Categorias na média': city.matchedCount,
    Inconsistências: city.inconsistencyCount,
  }))
}

/**
 * Linhas da tabela completa de uma cidade/tabela específica (todas as
 * categorias dela, não só as filtradas/ajustadas) — no mesmo formato de
 * colunas do arquivo original, pronta pra substituir a planilha de
 * referência. Usa o valor ajustado quando existe, senão o original.
 */
export function buildTabelaCompletaExportRows(
  tabela: string,
  allRecords: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
): Record<string, unknown>[] {
  return allRecords
    .filter((record) => record.city === tabela)
    .sort((a, b) => a.categoryDescription.localeCompare(b.categoryDescription, 'pt-BR'))
    .map((record) => {
      const adjustment = adjustments[adjustmentKey(record.city, record.categoryCode)]
      const { fidelity, limit } = resolveAdjustedValues(record, adjustment)
      return {
        Código: record.categoryCode,
        'Descrição da categoria': record.categoryDescription,
        '% Desc. padrão': fidelity,
        '% Desc. Limite': limit,
      }
    })
}

export function buildCategoryRankingRows(categories: CategorySummary[]): Record<string, unknown>[] {
  return categories.map((category) => ({
    Categoria: category.categoryDescription,
    Código: category.categoryCode,
    'Fidelidade média (%)': category.averageFidelity,
    'Limite médio (%)': category.averageLimit,
    'GAP médio (p.p.)': category.averageGap,
    'GAP mínimo (p.p.)': category.minGap,
    'GAP máximo (p.p.)': category.maxGap,
    'Mediana do GAP (p.p.)': category.medianGap,
    Cidades: category.cityCount,
  }))
}

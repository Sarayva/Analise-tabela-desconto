import { average } from './statistics'
import type { DiscountRecord, SourceFile } from './types'

export interface ComparedCategory {
  code: number
  description: string
  /** Desconto em cada tabela, na ordem em que foram escolhidas. */
  values: number[]
  /** Tabelas com o maior desconto. Vazio quando todas dão o mesmo. */
  highestIn: string[]
  /** Do maior para o menor desconto, em pontos percentuais. */
  difference: number
}

export interface ComparedTabela {
  tabela: string
  average: number | null
  /** Em quantas categorias ela dá mais desconto que todas as outras. */
  leadCount: number
}

export interface TabelaComparison {
  /** Categorias que todas as escolhidas têm, da maior diferença para a menor. */
  categories: ComparedCategory[]
  /** As escolhidas, da maior média para a menor. */
  tabelas: ComparedTabela[]
  /** Tabelas com a maior média. Mais de uma quando a média é a mesma com uma casa decimal, como aparece na tela. */
  highestAverageIn: string[]
  /** Categorias em que todas dão o mesmo desconto. */
  equalCount: number
  /** Categorias em que duas ou mais, mas não todas, dividem o maior desconto. */
  tiedCount: number
  /** Categorias que só parte das escolhidas tem, e que por isso ficam fora da comparação. */
  partialCount: number
}

/** Compara o desconto de Fidelidade ou de Limite entre tabelas, só nas categorias que todas elas têm. */
export function buildTabelaComparison(
  records: DiscountRecord[],
  tabelas: string[],
  side: SourceFile,
): TabelaComparison {
  const byCode = new Map<number, { description: string; valueByTabela: Map<string, number> }>()
  for (const record of records) {
    const value = side === 'fidelidade' ? record.fidelityPercentage : record.limitPercentage
    if (value === null || !tabelas.includes(record.city)) continue
    const category = byCode.get(record.categoryCode) ?? {
      description: record.categoryDescription,
      valueByTabela: new Map(),
    }
    category.valueByTabela.set(record.city, value)
    byCode.set(record.categoryCode, category)
  }

  const categories = Array.from(byCode)
    .filter(([, { valueByTabela }]) => valueByTabela.size === tabelas.length)
    .map(([code, { description, valueByTabela }]): ComparedCategory => {
      const values = tabelas.map((tabela) => valueByTabela.get(tabela)!)
      const highest = Math.max(...values)
      const difference = highest - Math.min(...values)
      return {
        code,
        description,
        values,
        highestIn: difference === 0 ? [] : tabelas.filter((_, index) => values[index] === highest),
        difference,
      }
    })
    .sort((a, b) => b.difference - a.difference || a.description.localeCompare(b.description, 'pt-BR'))

  const compared = tabelas
    .map((tabela, index) => ({
      tabela,
      average: average(categories.map(({ values }) => values[index])),
      leadCount: categories.filter(({ highestIn }) => highestIn.length === 1 && highestIn[0] === tabela).length,
    }))
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))

  const highestAverage = roundToDisplay(compared[0]?.average ?? null)
  return {
    categories,
    tabelas: compared,
    highestAverageIn:
      highestAverage === null
        ? []
        : compared.filter((item) => roundToDisplay(item.average) === highestAverage).map(({ tabela }) => tabela),
    equalCount: categories.filter(({ difference }) => difference === 0).length,
    tiedCount: categories.filter(({ highestIn }) => highestIn.length > 1).length,
    partialCount: byCode.size - categories.length,
  }
}

function roundToDisplay(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10) / 10
}

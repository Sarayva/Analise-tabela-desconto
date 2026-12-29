import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../../domain/buildDiscountRecords'
import type { Adjustment, EntryPair } from '../../domain/types'
import {
  buildCategoryRankingRows,
  buildCityRankingRows,
  buildRecordRows,
  buildTabelaCompletaExportRows,
} from '../buildExportRows'
import type { CategorySummary } from '../../domain/summarizeByCategory'
import type { CitySummary } from '../../domain/summarizeByCity'

function pair(overrides: Partial<EntryPair>): EntryPair {
  return {
    city: 'Loanda',
    categoryCode: 1,
    categoryDescription: 'GENERICOS',
    fidelityPercentage: 10,
    limitPercentage: 15,
    ...overrides,
  }
}

describe('buildRecordRows', () => {
  it('usa cabeçalhos de negócio e traduz a situação', () => {
    const [record] = buildDiscountRecords([pair({ fidelityPercentage: 20, limitPercentage: 15 })])
    const [row] = buildRecordRows([record])

    expect(row).toEqual({
      Cidade: 'Loanda',
      Código: 1,
      Categoria: 'GENERICOS',
      'Desconto Fidelidade (%)': 20,
      'Desconto Limite (%)': 15,
      'GAP (p.p.)': -5,
      Situação: 'Inconsistência',
    })
  })

  it('traduz sem_par corretamente', () => {
    const [record] = buildDiscountRecords([pair({ fidelityPercentage: null })])
    const [row] = buildRecordRows([record])
    expect(row.Situação).toBe('Sem par')
  })

  it('prefixa "Maringá — " no nome de uma tabela interna de Maringá (não é uma cidade)', () => {
    const [record] = buildDiscountRecords([pair({ city: 'Flex' })])
    const [row] = buildRecordRows([record])
    expect(row.Cidade).toBe('Maringá — Flex')
  })
})

describe('buildCityRankingRows', () => {
  it('mapeia os campos do resumo por cidade', () => {
    const city: CitySummary = {
      city: 'Loanda',
      averageFidelity: 15,
      averageLimit: 20,
      averageGap: 5,
      categoryCount: 10,
      recordCount: 12,
      matchedCount: 9,
      inconsistencyCount: 1,
    }
    expect(buildCityRankingRows([city])[0]).toEqual({
      Cidade: 'Loanda',
      'Fidelidade média (%)': 15,
      'Limite médio (%)': 20,
      'GAP médio (p.p.)': 5,
      Categorias: 10,
      'Categorias na média': 9,
      Inconsistências: 1,
    })
  })
})

describe('buildTabelaCompletaExportRows', () => {
  it('inclui todas as categorias da tabela, não só as passadas em algum subconjunto filtrado', () => {
    const records = buildDiscountRecords([
      pair({ city: 'Loanda', categoryCode: 1, categoryDescription: 'B GENERICOS' }),
      pair({ city: 'Loanda', categoryCode: 2, categoryDescription: 'A CONTROLADOS' }),
      pair({ city: 'Sarandi', categoryCode: 1, categoryDescription: 'B GENERICOS' }),
    ])

    const rows = buildTabelaCompletaExportRows('Loanda', records, {})

    expect(rows).toHaveLength(2)
    // ordenado por descrição da categoria
    expect(rows[0]).toEqual({
      Código: 2,
      'Descrição da categoria': 'A CONTROLADOS',
      '% Desc. padrão': 10,
      '% Desc. Limite': 15,
    })
  })

  it('usa o valor ajustado no lugar do original quando existe um ajuste', () => {
    const [record] = buildDiscountRecords([
      pair({ city: 'Loanda', categoryCode: 1, fidelityPercentage: 20, limitPercentage: 15 }),
    ])
    const adjustments: Record<string, Adjustment> = { 'Loanda::1': { fidelity: 12, limit: null } }

    const [row] = buildTabelaCompletaExportRows('Loanda', [record], adjustments)

    expect(row['% Desc. padrão']).toBe(12)
    expect(row['% Desc. Limite']).toBe(15)
  })
})

describe('buildCategoryRankingRows', () => {
  it('mapeia os campos do resumo por categoria', () => {
    const category: CategorySummary = {
      categoryCode: 418,
      categoryDescription: 'ANALGESICO GENERICO',
      averageFidelity: 17,
      averageLimit: 20,
      averageGap: 3,
      minGap: 1,
      maxGap: 5,
      medianGap: 3,
      cityCount: 10,
      cityWithMaxFidelity: null,
      cityWithMinFidelity: null,
      cityWithMaxGap: null,
      cityWithMinGap: null,
    }
    expect(buildCategoryRankingRows([category])[0]).toEqual({
      Categoria: 'ANALGESICO GENERICO',
      Código: 418,
      'Fidelidade média (%)': 17,
      'Limite médio (%)': 20,
      'GAP médio (p.p.)': 3,
      'GAP mínimo (p.p.)': 1,
      'GAP máximo (p.p.)': 5,
      'Mediana do GAP (p.p.)': 3,
      Cidades: 10,
    })
  })
})

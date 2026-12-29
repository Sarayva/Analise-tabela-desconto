import { describe, expect, it } from 'vitest'
import { fidelitySheet, limitSheet, samplePlanilha, storeSheet } from '../../data/__tests__/planilhaFixture'
import { parsePlanilha } from '../../data/parsePlanilha'
import type { SheetGrid } from '../../data/sheetGrid'
import { buildDataQualityReport } from '../buildDataQualityReport'

function report(sheets: SheetGrid[]) {
  const result = parsePlanilha(sheets)
  if (!result.ok) throw new Error(result.error.message)
  return buildDataQualityReport(result.value)
}

describe('buildDataQualityReport', () => {
  it('reporta combinações casadas e as que existem em uma aba só', () => {
    const result = report(samplePlanilha())
    expect(result.matchedCombinations).toHaveLength(4)
    expect(result.onlyInFidelity.map(({ city, categoryCode }) => [city, categoryCode])).toEqual([['Flex', 819]])
    expect(result.onlyInLimit).toEqual([])
    expect(result.totalCities).toBe(2)
    expect(result.totalCategories).toBe(3)
  })

  it('aponta nome diferente entre as abas e máx. menor que o padrão', () => {
    const result = report(samplePlanilha())
    expect(result.tabelaProblems.withDifferentNames.map(({ titles }) => titles)).toEqual([
      { fidelity: 'LOANA', limit: 'LOANDA', stores: 'LOANDA' },
    ])
    expect(result.maxBelowStandard).toMatchObject([{ city: 'Loanda', categoryCode: 530, percentage: 8, maxPercentage: 5 }])
  })

  it('aponta loja sem tabela, tabela sem par, tabela sem loja e categoria repetida', () => {
    const row = [418, 'ANALGESICO', 17, 17]
    const result = report([
      fidelitySheet([
        { title: '10 - SARANDI', rows: [row, row] },
        { title: '20 - TAPEJARA', rows: [row] },
        { title: '30 - LOANDA', rows: [row] },
      ]),
      limitSheet([
        { title: '11 - SARANDI', rows: [[418, 'ANALGESICO', 20]] },
        { title: '21 - TAPEJARA', rows: [[418, 'ANALGESICO', 20]] },
      ]),
      storeSheet([[8, 'SARANDI', 10, 11], [55, 'LOANDA', 30, 31]]),
    ])

    expect(result.tabelaProblems.storesWithoutTabela.map(({ storeCode }) => storeCode)).toEqual([55])
    expect(result.tabelaProblems.withoutPair.map(({ name }) => name)).toEqual(['Loanda'])
    expect(result.tabelaProblems.withoutStore.map(({ name }) => name)).toEqual(['Tapejara'])
    expect(result.duplicatesInFidelity).toHaveLength(1)
    expect(result.duplicatesInLimit).toHaveLength(0)
  })
})

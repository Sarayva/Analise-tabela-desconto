import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../buildDiscountRecords'
import { buildTabelaComparison } from '../buildTabelaComparison'

const pair = (city: string, categoryCode: number, fidelityPercentage: number | null, limitPercentage: number | null = 50) => ({
  city,
  categoryCode,
  categoryDescription: `CATEGORIA ${categoryCode}`,
  fidelityPercentage,
  limitPercentage,
})

describe('buildTabelaComparison', () => {
  const records = buildDiscountRecords([
    pair('Popular', 1, 6),
    pair('Prime', 1, 22),
    pair('Popular', 2, 20),
    pair('Prime', 2, 15),
    pair('Popular', 3, 10),
    pair('Prime', 3, 10),
    pair('Popular', 4, 30),
    pair('Loanda', 1, 99),
  ])

  it('compara só as escolhidas, da maior diferença para a menor', () => {
    const { categories } = buildTabelaComparison(records, ['Popular', 'Prime'], 'fidelidade')
    expect(categories).toEqual([
      { code: 1, description: 'CATEGORIA 1', values: [6, 22], highestIn: ['Prime'], difference: 16 },
      { code: 2, description: 'CATEGORIA 2', values: [20, 15], highestIn: ['Popular'], difference: 5 },
      { code: 3, description: 'CATEGORIA 3', values: [10, 10], highestIn: [], difference: 0 },
    ])
  })

  it('tira a média só das categorias em comum e conta quem dá mais', () => {
    const comparison = buildTabelaComparison(records, ['Popular', 'Prime'], 'fidelidade')
    expect(comparison.tabelas).toEqual([
      { tabela: 'Prime', average: 47 / 3, leadCount: 1 },
      { tabela: 'Popular', average: 12, leadCount: 1 },
    ])
    expect(comparison).toMatchObject({ highestAverageIn: ['Prime'], equalCount: 1, tiedCount: 0, partialCount: 1 })
  })

  it('usa o Limite quando pedido e ignora a categoria sem ele', () => {
    const comparison = buildTabelaComparison(
      buildDiscountRecords([pair('Popular', 1, 5, 20), pair('Prime', 1, 9, 12), pair('Popular', 2, 5, null), pair('Prime', 2, 9, 12)]),
      ['Popular', 'Prime'],
      'limite',
    )
    expect(comparison.categories).toMatchObject([{ code: 1, values: [20, 12], highestIn: ['Popular'] }])
    expect(comparison.partialCount).toBe(1)
  })

  it('com três tabelas, separa quem lidera sozinha de quem divide o maior desconto', () => {
    const comparison = buildTabelaComparison(
      buildDiscountRecords([pair('Flex', 1, 20), pair('Popular', 1, 20), pair('Prime', 1, 5)]),
      ['Flex', 'Popular', 'Prime'],
      'fidelidade',
    )
    expect(comparison.categories[0].highestIn).toEqual(['Flex', 'Popular'])
    expect(comparison.tabelas.map(({ leadCount }) => leadCount)).toEqual([0, 0, 0])
    expect(comparison).toMatchObject({ highestAverageIn: ['Flex', 'Popular'], tiedCount: 1, equalCount: 0 })
  })

  it('trata 0% como desconto e não como falta', () => {
    const comparison = buildTabelaComparison(
      buildDiscountRecords([pair('Flex', 1, 0), pair('Prime', 1, 5)]),
      ['Flex', 'Prime'],
      'fidelidade',
    )
    expect(comparison.categories[0]).toMatchObject({ values: [0, 5], highestIn: ['Prime'] })
  })

  it('não aponta maior média quando as escolhidas não têm nenhuma categoria em comum', () => {
    const comparison = buildTabelaComparison(
      buildDiscountRecords([pair('Flex', 1, 10), pair('Prime', 2, 5)]),
      ['Flex', 'Prime'],
      'fidelidade',
    )
    expect(comparison).toMatchObject({ categories: [], highestAverageIn: [], partialCount: 2 })
  })
})

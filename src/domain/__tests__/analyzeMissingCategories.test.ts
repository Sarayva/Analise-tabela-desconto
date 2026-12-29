import { describe, expect, it } from 'vitest'
import { analyzeMissingCategories } from '../analyzeMissingCategories'
import { buildDiscountRecords } from '../buildDiscountRecords'
import { adjustmentKey } from '../resolveAdjustedValues'
import type { EntryPair } from '../types'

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

describe('analyzeMissingCategories', () => {
  it('não aponta nada quando todas as tabelas têm as mesmas categorias nas duas abas', () => {
    const records = buildDiscountRecords([pair({ city: 'Loanda' }), pair({ city: 'Jandaia' })])

    expect(analyzeMissingCategories(records, {})).toEqual({
      totalCategories: 1,
      incompleteCategories: [],
      byTabela: [
        { tabela: 'Jandaia', missingInFidelity: 0, missingInLimit: 0 },
        { tabela: 'Loanda', missingInFidelity: 0, missingInLimit: 0 },
      ],
    })
  })

  it('aponta a categoria que falta numa tabela inteira', () => {
    const records = buildDiscountRecords([
      pair({ city: 'Loanda', categoryCode: 1 }),
      pair({ city: 'Loanda', categoryCode: 2, categoryDescription: 'SO EM LOANDA' }),
      pair({ city: 'Jandaia', categoryCode: 1 }),
    ])

    const analysis = analyzeMissingCategories(records, {})

    expect(analysis.totalCategories).toBe(2)
    expect(analysis.incompleteCategories).toEqual([
      {
        code: 2,
        description: 'SO EM LOANDA',
        fidelity: { presentIn: ['Loanda'], missingIn: ['Jandaia'] },
        limit: { presentIn: ['Loanda'], missingIn: ['Jandaia'] },
      },
    ])
    expect(analysis.byTabela[0]).toEqual({ tabela: 'Jandaia', missingInFidelity: 1, missingInLimit: 1 })
  })

  it('aponta a categoria que só existe de um lado, mesmo estando em todas as tabelas', () => {
    const records = buildDiscountRecords([
      pair({ city: 'Loanda', limitPercentage: null }),
      pair({ city: 'Jandaia' }),
    ])

    const [category] = analyzeMissingCategories(records, {}).incompleteCategories

    expect(category.fidelity.missingIn).toEqual([])
    expect(category.limit).toEqual({ presentIn: ['Jandaia'], missingIn: ['Loanda'] })
  })

  it('trata desconto de 0% como categoria presente', () => {
    const records = buildDiscountRecords([pair({ fidelityPercentage: 0, limitPercentage: 0 })])

    expect(analyzeMissingCategories(records, {}).incompleteCategories).toEqual([])
  })

  it('conta como presente o lado que já foi preenchido por ajuste', () => {
    const records = buildDiscountRecords([pair({ limitPercentage: null })])
    const adjustments = { [adjustmentKey('Loanda', 1)]: { fidelity: null, limit: 20 } }

    expect(analyzeMissingCategories(records, adjustments).incompleteCategories).toEqual([])
  })

  it('ordena da categoria e da tabela com mais faltas para as com menos', () => {
    const records = buildDiscountRecords([
      pair({ city: 'Loanda', categoryCode: 1 }),
      pair({ city: 'Loanda', categoryCode: 2 }),
      pair({ city: 'Loanda', categoryCode: 3 }),
      pair({ city: 'Jandaia', categoryCode: 1 }),
      pair({ city: 'Jandaia', categoryCode: 2, limitPercentage: null }),
      pair({ city: 'Sarandi', categoryCode: 1 }),
      pair({ city: 'Sarandi', categoryCode: 2 }),
      pair({ city: 'Sarandi', categoryCode: 3 }),
    ])

    const analysis = analyzeMissingCategories(records, {})

    expect(analysis.incompleteCategories.map(({ code }) => code)).toEqual([3, 2])
    expect(analysis.byTabela.map(({ tabela }) => tabela)).toEqual(['Jandaia', 'Loanda', 'Sarandi'])
  })
})

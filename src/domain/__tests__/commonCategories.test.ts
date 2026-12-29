import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../buildDiscountRecords'
import { findCommonCategories } from '../commonCategories'

const pair = (city: string, categoryCode: number, limitPercentage: number | null = 15) => ({
  city,
  categoryCode,
  categoryDescription: 'CATEGORIA',
  fidelityPercentage: 10,
  limitPercentage,
})

describe('findCommonCategories', () => {
  it('traz só as categorias que todas as tabelas têm dos dois lados', () => {
    const records = buildDiscountRecords([
      pair('Loanda', 1),
      pair('Loanda', 2),
      pair('Loanda', 3),
      pair('Jandaia', 1),
      pair('Jandaia', 3, null),
    ])
    expect(findCommonCategories(records)).toEqual(new Set([1]))
  })

  it('devolve vazio sem registros', () => {
    expect(findCommonCategories([])).toEqual(new Set())
  })
})

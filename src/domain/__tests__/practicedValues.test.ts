import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../buildDiscountRecords'
import { findMostCommonValue, listPracticedValues } from '../practicedValues'

const pair = (city: string, fidelityPercentage: number | null, limitPercentage: number | null, categoryCode = 1) => ({
  city,
  categoryCode,
  categoryDescription: 'GENERICOS',
  fidelityPercentage,
  limitPercentage,
})

describe('listPracticedValues', () => {
  it('lista as tabelas da categoria, em ordem alfabética e com os ajustes', () => {
    const records = buildDiscountRecords([
      pair('Sarandi', 21, 23),
      pair('Jandaia', 20, null),
      pair('Loanda', 21, null),
      pair('Sarandi', 5, 6, 2),
    ])
    const adjustments = { 'Jandaia::1': { fidelity: null, limit: 24 } }

    expect(listPracticedValues(records, adjustments, 1)).toEqual([
      { tabela: 'Jandaia', fidelity: 20, limit: 24 },
      { tabela: 'Loanda', fidelity: 21, limit: null },
      { tabela: 'Sarandi', fidelity: 21, limit: 23 },
    ])
  })
})

describe('findMostCommonValue', () => {
  const value = (tabela: string, fidelity: number | null, limit: number | null) => ({ tabela, fidelity, limit })

  it('devolve o par que mais se repete', () => {
    expect(findMostCommonValue([value('A', 21, 23), value('B', 8, 20), value('C', 21, 23)])).toEqual({
      fidelity: 21,
      limit: 23,
      tabelaCount: 2,
    })
  })

  it('não sugere nada quando há empate, nenhuma repetição ou nenhum valor', () => {
    expect(findMostCommonValue([value('A', 1, 2), value('B', 1, 2), value('C', 3, 4), value('D', 3, 4)])).toBeNull()
    expect(findMostCommonValue([value('A', 21, 23), value('B', 8, 20)])).toBeNull()
    expect(findMostCommonValue([])).toBeNull()
  })
})

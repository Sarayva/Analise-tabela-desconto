import { describe, expect, it } from 'vitest'
import { buildAddedRecords, findAddedKeys } from '../addedRecords'
import { buildDiscountRecords } from '../buildDiscountRecords'

const records = buildDiscountRecords([
  { city: 'Loanda', categoryCode: 1, categoryDescription: 'GENERICOS', fidelityPercentage: 10, limitPercentage: 15 },
  { city: 'Jandaia', categoryCode: 1, categoryDescription: 'GENERICOS', fidelityPercentage: 10, limitPercentage: 15 },
  { city: 'Jandaia', categoryCode: 2, categoryDescription: 'SIMILARES', fidelityPercentage: 8, limitPercentage: null },
])

describe('findAddedKeys', () => {
  it('encontra só os ajustes de categoria que a tabela não tinha', () => {
    const adjustments = {
      'Loanda::1': { fidelity: 12, limit: null },
      'Jandaia::2': { fidelity: null, limit: 9 },
      'Loanda::2': { fidelity: 8, limit: 9 },
    }
    expect(findAddedKeys(records, adjustments)).toEqual(['Loanda::2'])
  })

  it('ignora ajuste vazio e o de tabela ou categoria que a planilha não tem', () => {
    const adjustments = {
      'Loanda::2': { fidelity: null, limit: null },
      'Loanda::99': { fidelity: 8, limit: 9 },
      'Outra::2': { fidelity: 8, limit: 9 },
    }
    expect(findAddedKeys(records, adjustments)).toEqual([])
  })
})

describe('buildAddedRecords', () => {
  it('cria o registro sem valor original, com a descrição usada nas outras tabelas', () => {
    expect(buildAddedRecords(records, ['Loanda::2'])).toEqual([
      {
        city: 'Loanda',
        categoryCode: 2,
        categoryDescription: 'SIMILARES',
        fidelityPercentage: null,
        limitPercentage: null,
        gap: null,
        situation: 'sem_par',
      },
    ])
  })
})

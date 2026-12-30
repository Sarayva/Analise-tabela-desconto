import { describe, expect, it } from 'vitest'
import { applyAdjustments } from '../applyAdjustments'
import { buildDiscountRecords } from '../buildDiscountRecords'

const records = buildDiscountRecords([
  { city: 'Loanda', categoryCode: 1, categoryDescription: 'ANALGESICO', fidelityPercentage: 20, limitPercentage: 15 },
  { city: 'Loanda', categoryCode: 2, categoryDescription: 'SIMILAR', fidelityPercentage: 10, limitPercentage: null },
  { city: 'Flex', categoryCode: 1, categoryDescription: 'ANALGESICO', fidelityPercentage: 5, limitPercentage: 15 },
])

describe('applyAdjustments', () => {
  it('sem ajuste, devolve os registros da planilha', () => {
    expect(applyAdjustments(records, {})).toEqual({ records, changes: [] })
  })

  it('refaz o GAP e a situação com o valor ajustado, sem mexer no registro original', () => {
    const { records: adjusted, changes } = applyAdjustments(records, { 'Loanda::1': { fidelity: 15, limit: 20 } })

    expect(adjusted[0]).toMatchObject({ fidelityPercentage: 15, limitPercentage: 20, gap: 5, situation: 'regular' })
    expect(adjusted[2]).toBe(records[2])
    expect(changes).toEqual([{ before: records[0], after: adjusted[0] }])
    expect(records[0]).toMatchObject({ fidelityPercentage: 20, situation: 'inconsistencia' })
  })

  it('completa o lado que faltava', () => {
    const { records: adjusted } = applyAdjustments(records, { 'Loanda::2': { fidelity: null, limit: 10 } })
    expect(adjusted[1]).toMatchObject({ fidelityPercentage: 10, limitPercentage: 10, situation: 'sem_espaco_adicional' })
  })

  it('inclui a categoria que só existe por ajuste, e ignora a que a planilha não conhece', () => {
    const { records: adjusted, changes } = applyAdjustments(records, {
      'Flex::2': { fidelity: 8, limit: 12 },
      'Flex::999': { fidelity: 8, limit: 12 },
    })
    expect(adjusted).toHaveLength(4)
    expect(adjusted[3]).toMatchObject({ city: 'Flex', categoryDescription: 'SIMILAR', gap: 4, situation: 'regular' })
    expect(changes).toHaveLength(1)
    expect(changes[0].before).toMatchObject({ fidelityPercentage: null, limitPercentage: null })
  })

  it('não conta como ajuste o valor igual ao da planilha', () => {
    expect(applyAdjustments(records, { 'Flex::1': { fidelity: 5, limit: null } }).changes).toEqual([])
  })
})

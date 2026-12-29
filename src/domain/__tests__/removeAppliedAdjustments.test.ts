import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../buildDiscountRecords'
import { removeAppliedAdjustments } from '../removeAppliedAdjustments'

const records = buildDiscountRecords([
  { city: 'Loanda', categoryCode: 1, categoryDescription: 'A', fidelityPercentage: 10, limitPercentage: 15 },
])

describe('removeAppliedAdjustments', () => {
  it('descarta o que a planilha já traz e mantém o que ainda falta', () => {
    expect(removeAppliedAdjustments({ 'Loanda::1': { fidelity: 10, limit: null } }, records)).toEqual({})
    expect(removeAppliedAdjustments({ 'Loanda::1': { fidelity: 10, limit: 20 } }, records)).toEqual({
      'Loanda::1': { fidelity: null, limit: 20 },
    })
  })

  it('mantém ajustes de categorias que não estão na planilha', () => {
    const adjustments = { 'Sarandi::9': { fidelity: 5, limit: null } }
    expect(removeAppliedAdjustments(adjustments, records)).toEqual(adjustments)
  })
})

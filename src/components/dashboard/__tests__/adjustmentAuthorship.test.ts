import { describe, expect, it } from 'vitest'
import { formatAdjustmentAuthorship } from '../adjustmentAuthorship'

describe('formatAdjustmentAuthorship', () => {
  it('mostra autor, data/hora local e origem', () => {
    const updatedAt = new Date(2026, 9, 2, 14, 30).toISOString()
    expect(
      formatAdjustmentAuthorship({ fidelity: 12, limit: null, updatedBy: 'Maria', updatedAt, origin: 'em_massa' }),
    ).toBe('Ajustado por Maria em 02/10/2026 14:30 · em massa')
  })

  it('identifica um ajuste individual', () => {
    const updatedAt = new Date(2026, 0, 5, 9, 5).toISOString()
    expect(
      formatAdjustmentAuthorship({ fidelity: null, limit: 20, updatedBy: 'João', updatedAt, origin: 'individual' }),
    ).toBe('Ajustado por João em 05/01/2026 09:05 · individual')
  })

  it('não inventa autoria para um ajuste salvo antes do registro', () => {
    expect(formatAdjustmentAuthorship({ fidelity: 12, limit: null })).toBe(
      'Sem registro de autoria (anterior a esta versão)',
    )
  })
})

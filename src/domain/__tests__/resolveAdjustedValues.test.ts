import { describe, expect, it } from 'vitest'
import { invertAdjustedValues, resolveAdjustedValues } from '../resolveAdjustedValues'
import type { DiscountRecord } from '../types'

function record(overrides: Partial<DiscountRecord> = {}): DiscountRecord {
  return {
    city: 'Loanda',
    categoryCode: 418,
    categoryDescription: 'ANALGESICO GENERICO',
    fidelityPercentage: 20,
    limitPercentage: 15,
    gap: -5,
    situation: 'inconsistencia',
    ...overrides,
  }
}

describe('resolveAdjustedValues', () => {
  it('sem ajuste, usa os valores originais do registro', () => {
    expect(resolveAdjustedValues(record(), undefined)).toEqual({ fidelity: 20, limit: 15, gap: -5 })
  })

  it('com ajuste de fidelidade, recalcula o GAP com o valor ajustado', () => {
    expect(resolveAdjustedValues(record(), { fidelity: 12, limit: null })).toEqual({
      fidelity: 12,
      limit: 15,
      gap: 3,
    })
  })

  it('com ajuste de limite, recalcula o GAP com o valor ajustado', () => {
    expect(resolveAdjustedValues(record(), { fidelity: null, limit: 25 })).toEqual({
      fidelity: 20,
      limit: 25,
      gap: 5,
    })
  })

  it('com os dois ajustados, usa os dois valores novos', () => {
    expect(resolveAdjustedValues(record(), { fidelity: 10, limit: 18 })).toEqual({
      fidelity: 10,
      limit: 18,
      gap: 8,
    })
  })

  it('não calcula GAP se um dos dois lados (original ou ajustado) for null (sem par)', () => {
    const semPar = record({ limitPercentage: null, gap: null, situation: 'sem_par' })
    expect(resolveAdjustedValues(semPar, undefined)).toEqual({ fidelity: 20, limit: null, gap: null })
  })
})

describe('invertAdjustedValues', () => {
  it('troca a Fidelidade pelo Limite da planilha', () => {
    expect(invertAdjustedValues(record(), undefined)).toEqual({ fidelity: 15, limit: 20 })
  })

  it('troca o valor que já foi ajustado, e não o da planilha', () => {
    expect(invertAdjustedValues(record(), { fidelity: 18, limit: null })).toEqual({ fidelity: 15, limit: 18 })
  })

  it('remove o ajuste quando a troca volta aos valores da planilha', () => {
    const regular = record({ fidelityPercentage: 15, limitPercentage: 20, gap: 5, situation: 'regular' })
    expect(invertAdjustedValues(regular, { fidelity: 20, limit: 15 })).toBeNull()
  })
})

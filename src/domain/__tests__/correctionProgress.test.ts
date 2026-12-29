import { describe, expect, it } from 'vitest'
import {
  resolveCorrectionStatus,
  summarizeCorrectionProgress,
  summarizeCorrectionProgressByCity,
} from '../correctionProgress'
import { adjustmentKey } from '../resolveAdjustedValues'
import type { DiscountRecord } from '../types'

const inconsistent: DiscountRecord = {
  city: 'Loanda',
  categoryCode: 1,
  categoryDescription: 'ANALGESICO',
  fidelityPercentage: 20,
  limitPercentage: 15,
  gap: -5,
  situation: 'inconsistencia',
}
const regular: DiscountRecord = {
  ...inconsistent,
  categoryCode: 2,
  limitPercentage: 25,
  gap: 5,
  situation: 'regular',
}
const unmatched: DiscountRecord = {
  ...inconsistent,
  categoryCode: 3,
  limitPercentage: null,
  gap: null,
  situation: 'sem_par',
}

describe('resolveCorrectionStatus', () => {
  it('sem ajuste, segue a situação da planilha', () => {
    expect(resolveCorrectionStatus(inconsistent, undefined)).toBe('pendente')
    expect(resolveCorrectionStatus(regular, undefined)).toBe('sem_inconsistencia')
    expect(resolveCorrectionStatus(unmatched, undefined)).toBe('sem_inconsistencia')
  })

  it('considera corrigida quando a Fidelidade fica igual ou abaixo do Limite', () => {
    expect(resolveCorrectionStatus(inconsistent, { fidelity: 15, limit: null })).toBe('corrigida')
    expect(resolveCorrectionStatus(inconsistent, { fidelity: null, limit: 30 })).toBe('corrigida')
  })

  it('continua pendente quando o ajuste não é suficiente', () => {
    expect(resolveCorrectionStatus(inconsistent, { fidelity: 18, limit: null })).toBe('pendente')
  })

  it('aponta a inconsistência criada por um ajuste, inclusive em registro sem par', () => {
    expect(resolveCorrectionStatus(regular, { fidelity: 30, limit: null })).toBe('criada_pelo_ajuste')
    expect(resolveCorrectionStatus(unmatched, { fidelity: null, limit: 10 })).toBe('criada_pelo_ajuste')
  })
})

describe('summarizeCorrectionProgress', () => {
  it('conta o que foi corrigido, o que falta e o que o ajuste criou', () => {
    const records = [inconsistent, { ...inconsistent, categoryCode: 4 }, regular, unmatched]
    const adjustments = {
      [adjustmentKey('Loanda', 1)]: { fidelity: 10, limit: null },
      [adjustmentKey('Loanda', 2)]: { fidelity: 40, limit: null },
      [adjustmentKey('Sarandi', 4)]: { fidelity: 1, limit: null },
    }
    expect(summarizeCorrectionProgress(records, adjustments)).toEqual({
      total: 2,
      corrected: 1,
      createdByAdjustment: 1,
      remaining: 2,
    })
  })

  it('zera tudo quando não há registros', () => {
    expect(summarizeCorrectionProgress([], {})).toEqual({
      total: 0,
      corrected: 0,
      createdByAdjustment: 0,
      remaining: 0,
    })
  })
})

describe('summarizeCorrectionProgressByCity', () => {
  it('separa por tabela e mantém as que não têm nada a corrigir', () => {
    const byCity = summarizeCorrectionProgressByCity(
      [inconsistent, { ...inconsistent, city: 'Sarandi' }, { ...regular, city: 'Flex' }],
      { [adjustmentKey('Loanda', 1)]: { fidelity: 10, limit: null } },
    )
    expect(byCity.get('Loanda')).toEqual({ total: 1, corrected: 1, createdByAdjustment: 0, remaining: 0 })
    expect(byCity.get('Sarandi')).toEqual({ total: 1, corrected: 0, createdByAdjustment: 0, remaining: 1 })
    expect(byCity.get('Flex')).toEqual({ total: 0, corrected: 0, createdByAdjustment: 0, remaining: 0 })
  })
})

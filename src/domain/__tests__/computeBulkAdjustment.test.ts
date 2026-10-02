import { describe, expect, it } from 'vitest'
import { computeBulkAdjustment } from '../computeBulkAdjustment'
import type { DiscountRecord } from '../types'

function record(overrides: Partial<DiscountRecord> = {}): DiscountRecord {
  return {
    city: 'Loanda',
    categoryCode: 1,
    categoryDescription: 'GENERICOS',
    fidelityPercentage: 17,
    limitPercentage: 20,
    gap: 3,
    situation: 'regular',
    ...overrides,
  }
}

describe('computeBulkAdjustment', () => {
  it('com base em fidelidade, mantém a fidelidade e recalcula o limite (fidelidade + gap)', () => {
    const records = [record({ categoryCode: 1, fidelityPercentage: 17, limitPercentage: 20 })]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5)

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: null, limit: 22 }])
    expect(result.skippedCount).toBe(0)
  })

  it('com base em limite, mantém o limite e recalcula a fidelidade (limite - gap)', () => {
    const records = [record({ categoryCode: 1, fidelityPercentage: 17, limitPercentage: 20 })]

    const result = computeBulkAdjustment(records, 'Loanda', 'limite', 5)

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: 15, limit: null }])
    expect(result.skippedCount).toBe(0)
  })

  it('só considera registros da tabela escolhida, ignora as outras', () => {
    const records = [
      record({ city: 'Loanda', categoryCode: 1 }),
      record({ city: 'Sarandi', categoryCode: 1 }),
    ]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5)

    expect(result.entries).toHaveLength(1)
  })

  it('pula categorias sem o valor de base (existem só no outro arquivo) e conta quantas', () => {
    const records = [
      record({ categoryCode: 1, fidelityPercentage: 17 }),
      record({ categoryCode: 2, fidelityPercentage: null, limitPercentage: 20, situation: 'sem_par' }),
    ]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5)

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: null, limit: 22 }])
    expect(result.skippedCount).toBe(1)
  })

  it('aceita GAP negativo (limite abaixo da fidelidade, ou fidelidade acima do limite) sem travar', () => {
    const records = [record({ categoryCode: 1, fidelityPercentage: 17, limitPercentage: 20 })]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', -3)

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: null, limit: 14 }])
  })

  it('usa o valor editado (baseOverrides) no lugar do original quando presente, e grava esse valor como ajuste da base', () => {
    const records = [record({ categoryCode: 1, fidelityPercentage: 15, limitPercentage: 20 })]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5, { 1: 17 })

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: 17, limit: 22 }])
  })

  it('preenche uma categoria sem valor original (sem_par) quando o usuário edita a base — deixa de ser pulada', () => {
    const records = [
      record({ categoryCode: 2, fidelityPercentage: null, limitPercentage: null, gap: null, situation: 'sem_par' }),
    ]

    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5, { 2: 10 })

    expect(result.entries).toEqual([{ categoryCode: 2, fidelity: 10, limit: 15 }])
    expect(result.skippedCount).toBe(0)
  })

  it('sem edição pra uma categoria, ignora qualquer ajuste anterior e usa sempre o valor original do arquivo', () => {
    const records = [record({ categoryCode: 1, fidelityPercentage: 17, limitPercentage: 20 })]

    // baseOverrides vazio pra essa categoria = comportamento igual ao padrão, não reaproveita nada de fora
    const result = computeBulkAdjustment(records, 'Loanda', 'fidelidade', 5, {})

    expect(result.entries).toEqual([{ categoryCode: 1, fidelity: null, limit: 22 }])
  })
})

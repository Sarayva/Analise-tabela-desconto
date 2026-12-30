import { describe, expect, it } from 'vitest'
import { buildDiscountRecords } from '../../../domain/buildDiscountRecords'
import { adjustmentKey } from '../../../domain/resolveAdjustedValues'
import {
  describeRecordSituation,
  listColumnOptions,
  matchesColumnFilters,
  setColumnFilter,
} from '../recordColumnFilters'

const [inconsistent, regular, equal, unmatched] = buildDiscountRecords([
  { city: 'Loanda', categoryCode: 418, categoryDescription: 'ANALGESICO', fidelityPercentage: 20, limitPercentage: 15 },
  { city: 'Flex', categoryCode: 418, categoryDescription: 'ANALGESICO', fidelityPercentage: 5, limitPercentage: 15 },
  { city: 'Loanda', categoryCode: 53, categoryDescription: 'SIMILAR', fidelityPercentage: 10, limitPercentage: 10 },
  { city: 'Flex', categoryCode: 53, categoryDescription: 'SIMILAR', fidelityPercentage: 10, limitPercentage: null },
])
const records = [inconsistent, regular, equal, unmatched]
const labels = (column: Parameters<typeof listColumnOptions>[1]) =>
  listColumnOptions(records, column, {}).map(({ label }) => label)

describe('describeRecordSituation', () => {
  it('sem ajuste, descreve a situação da planilha', () => {
    expect(records.map((record) => describeRecordSituation(record, undefined))).toEqual([
      'Inconsistência',
      'Regular',
      'Sem espaço adicional',
      'Sem par',
    ])
  })

  it('com ajuste, descreve o efeito dele', () => {
    expect(describeRecordSituation(inconsistent, { fidelity: 12, limit: null })).toBe('Corrigida')
    expect(describeRecordSituation(inconsistent, { fidelity: 18, limit: null })).toBe('Ainda inconsistente')
    expect(describeRecordSituation(regular, { fidelity: 30, limit: null })).toBe('Criada pelo ajuste')
    expect(describeRecordSituation(unmatched, { fidelity: null, limit: 20 })).toBe('Regular')
  })

  it('ajuste vazio conta como sem ajuste', () => {
    expect(describeRecordSituation(inconsistent, { fidelity: null, limit: null })).toBe('Inconsistência')
  })
})

describe('listColumnOptions', () => {
  it('junta os valores repetidos e conta os registros', () => {
    expect(listColumnOptions(records, 'city', {})).toEqual([
      { label: 'Loanda', count: 2 },
      { label: 'Maringá — Flex', count: 2 },
    ])
  })

  it('ordena números pelo valor, e não como texto, com o vazio no fim', () => {
    expect(labels('categoryCode')).toEqual(['53', '418'])
    expect(labels('fidelityPercentage')).toEqual(['5,0%', '10,0%', '20,0%'])
    expect(labels('limitPercentage')).toEqual(['10,0%', '15,0%', '—'])
    expect(labels('gap')).toEqual(['-5,0 p.p.', '0,0 p.p.', '10,0 p.p.', '—'])
  })
})

describe('matchesColumnFilters', () => {
  const filter = (filters: Parameters<typeof matchesColumnFilters>[1], adjustments = {}) =>
    records.filter((record) => matchesColumnFilters(record, filters, adjustments))

  it('sem filtro, passa tudo', () => {
    expect(filter({})).toEqual(records)
  })

  it('aceita qualquer valor marcado na coluna e exige todas as colunas', () => {
    expect(filter({ fidelityPercentage: new Set(['5,0%', '20,0%']) })).toEqual([inconsistent, regular])
    expect(filter({ fidelityPercentage: new Set(['5,0%', '20,0%']), city: new Set(['Loanda']) })).toEqual([inconsistent])
  })

  it('filtra a situação já com o ajuste, e o valor pelo da planilha', () => {
    const adjustments = { [adjustmentKey('Loanda', 418)]: { fidelity: 12, limit: null } }
    expect(filter({ situation: new Set(['Corrigida']) }, adjustments)).toEqual([inconsistent])
    expect(filter({ fidelityPercentage: new Set(['20,0%']) }, adjustments)).toEqual([inconsistent])
  })
})

describe('setColumnFilter', () => {
  it('troca ou remove só o filtro da coluna', () => {
    const filters = { city: new Set(['Loanda']), gap: new Set(['—']) }
    expect(setColumnFilter(filters, 'gap', undefined)).toEqual({ city: filters.city })
    expect(setColumnFilter(filters, 'gap', new Set(['0,0 p.p.']))).toEqual({ ...filters, gap: new Set(['0,0 p.p.']) })
  })
})

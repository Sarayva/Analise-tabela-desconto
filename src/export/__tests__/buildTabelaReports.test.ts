import { describe, expect, it } from 'vitest'
import { applyAdjustments } from '../../domain/applyAdjustments'
import { buildDiscountRecords } from '../../domain/buildDiscountRecords'
import type { Adjustment } from '../../domain/types'
import { buildTabelaReports, REPORT_COLUMNS, type ReportKind } from '../buildTabelaReports'

const records = buildDiscountRecords([
  { city: 'Loanda', categoryCode: 1, categoryDescription: 'SIMILAR', fidelityPercentage: 34, limitPercentage: 26 },
  { city: 'Loanda', categoryCode: 2, categoryDescription: 'ANALGESICO', fidelityPercentage: 0.3, limitPercentage: 15 },
  { city: 'Flex', categoryCode: 1, categoryDescription: 'SIMILAR', fidelityPercentage: 5, limitPercentage: null },
  { city: 'Sarandi', categoryCode: 1, categoryDescription: 'SIMILAR', fidelityPercentage: 5, limitPercentage: 9 },
  { city: 'Sarandi', categoryCode: 2, categoryDescription: 'ANALGESICO', fidelityPercentage: 5, limitPercentage: 9 },
])
const adjustments: Record<string, Adjustment> = {
  'Loanda::1': { fidelity: 26, limit: 34 },
  'Loanda::2': { fidelity: 0.1, limit: null },
  'Flex::2': { fidelity: 8, limit: 12 },
}
const build = (kind: ReportKind, applied = adjustments) => buildTabelaReports(kind, applyAdjustments(records, applied))

describe('buildTabelaReports', () => {
  it('ajustes: só as tabelas e as linhas que mudaram, com o valor novo e onde mudou', () => {
    expect(build('ajustes')).toEqual([
      {
        tabela: 'Loanda',
        rows: [
          [2, 'ANALGESICO', 0.1, 15, 'Fidelidade'],
          [1, 'SIMILAR', 26, 34, 'Fidelidade e Limite'],
        ],
      },
      { tabela: 'Flex', rows: [[2, 'ANALGESICO', 8, 12, 'Fidelidade e Limite']] },
    ])
  })

  it('antes e depois: valor antigo, novo, diferença sem sobra decimal e o que aconteceu', () => {
    const [loanda, flex] = build('antes-e-depois')
    expect(loanda.rows).toEqual([
      [2, 'ANALGESICO', 0.3, 0.1, -0.2, 15, 15, 0, 'Alterado'],
      [1, 'SIMILAR', 34, 26, -8, 26, 34, 8, 'Corrigido'],
    ])
    expect(flex.rows).toEqual([[2, 'ANALGESICO', null, 8, null, null, 12, null, 'Preenchido']])
  })

  it('antes e depois: avisa quando o ajuste deixou a Fidelidade maior que o Limite', () => {
    const [sarandi] = build('antes-e-depois', { 'Sarandi::1': { fidelity: 20, limit: null } })
    expect(sarandi.rows[0].at(-1)).toBe('Fidelidade maior que o Limite')
  })

  it('pendências: inconsistências primeiro e depois as categorias que faltam, em cada tabela', () => {
    expect(build('pendencias', {})).toEqual([
      { tabela: 'Loanda', rows: [[1, 'SIMILAR', 34, 26, -8, 'Fidelidade maior que o Limite']] },
      {
        tabela: 'Flex',
        rows: [
          [2, 'ANALGESICO', null, null, null, 'Falta na Fidelidade e no Limite'],
          [1, 'SIMILAR', 5, null, null, 'Falta no Limite'],
        ],
      },
    ])
  })

  it('pendências: o que já foi resolvido por ajuste sai da lista', () => {
    expect(build('pendencias')).toEqual([{ tabela: 'Flex', rows: [[1, 'SIMILAR', 5, null, null, 'Falta no Limite']] }])
  })

  it('corrigidas: todas as tabelas e categorias, com os valores em vigor', () => {
    const reports = build('corrigidas')
    expect(reports.map(({ tabela, rows }) => [tabela, rows.length])).toEqual([
      ['Loanda', 2],
      ['Flex', 2],
      ['Sarandi', 2],
    ])
    expect(reports[0].rows[1]).toEqual([1, 'SIMILAR', 26, 34])
  })

  it('sem ajuste, não há o que exportar em ajustes', () => {
    expect(build('ajustes', {})).toEqual([])
    expect(build('antes-e-depois', {})).toEqual([])
  })

  it.each(Object.keys(REPORT_COLUMNS) as ReportKind[])('%s: cada linha tem um valor por coluna', (kind) => {
    for (const { rows } of build(kind)) {
      for (const row of rows) expect(row).toHaveLength(REPORT_COLUMNS[kind].length)
    }
  })
})

import { describe, expect, it } from 'vitest'
import type { AdjustmentHistoryEvent } from '../../domain/types'
import { buildHistoryExportRows } from '../buildHistoryExportRows'

const event: AdjustmentHistoryEvent = {
  at: new Date(2026, 9, 2, 14, 30).toISOString(),
  by: 'Maria',
  action: 'ajuste_em_massa',
  tabela: 'Loanda',
  categoryCode: 418,
  before: { fidelity: null, limit: 20 },
  after: { fidelity: 12, limit: 17 },
}

describe('buildHistoryExportRows', () => {
  it('usa cabeçalhos de negócio, data local e a descrição da categoria quando disponível', () => {
    const descriptions = new Map([['Loanda::418', 'ANALGESICO GENERICO']])

    expect(buildHistoryExportRows([event], descriptions)).toEqual([
      {
        'Data/hora': '02/10/2026 14:30',
        Autor: 'Maria',
        Ação: 'Ajuste em massa',
        Tabela: 'Loanda',
        Código: 418,
        Categoria: 'ANALGESICO GENERICO',
        'Ajuste Fidelidade antes (%)': null,
        'Ajuste Fidelidade depois (%)': 12,
        'Ajuste Limite antes (%)': 20,
        'Ajuste Limite depois (%)': 17,
      },
    ])
  })

  it('deixa a descrição vazia quando os arquivos não estão carregados e prefixa tabelas de Maringá', () => {
    const [row] = buildHistoryExportRows([{ ...event, tabela: 'Flex', action: 'remocao' }], new Map())

    expect(row.Categoria).toBe('')
    expect(row.Tabela).toBe('Maringá — Flex')
    expect(row.Ação).toBe('Remoção')
  })

  it('mantém a ordem dos eventos', () => {
    const rows = buildHistoryExportRows([event, { ...event, by: 'João' }], new Map())
    expect(rows.map((row) => row.Autor)).toEqual(['Maria', 'João'])
  })
})

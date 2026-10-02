import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as XLSX from 'xlsx'
import { buildDiscountRecords } from '../../domain/buildDiscountRecords'
import type { Adjustment, EntryPair } from '../../domain/types'
import { downloadWorkbook } from '../downloadWorkbook'
import { exportTabelaToExcel } from '../exportTabelaToExcel'

// Sem o mock, XLSX.writeFile gravaria um arquivo de verdade no disco durante o teste.
vi.mock('../downloadWorkbook', () => ({ downloadWorkbook: vi.fn() }))

const downloadWorkbookMock = vi.mocked(downloadWorkbook)

function pair(overrides: Partial<EntryPair>): EntryPair {
  return {
    city: 'Loanda',
    categoryCode: 1,
    categoryDescription: 'GENERICOS',
    fidelityPercentage: 10,
    limitPercentage: 15,
    ...overrides,
  }
}

function lastDownload() {
  const [workbook, fileName] = downloadWorkbookMock.mock.calls.at(-1)!
  return { workbook, fileName }
}

describe('exportTabelaToExcel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 9, 2, 10, 0))
    downloadWorkbookMock.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('nomeia o arquivo com a tabela e a data', async () => {
    await exportTabelaToExcel('Loanda', buildDiscountRecords([pair({})]), {})
    expect(lastDownload().fileName).toBe('Loanda-2026-10-02.xlsx')
  })

  it('usa o rótulo "Maringá — " para uma tabela interna de Maringá', async () => {
    await exportTabelaToExcel('Flex', buildDiscountRecords([pair({ city: 'Flex' })]), {})
    expect(lastDownload().fileName).toBe('Maringá — Flex-2026-10-02.xlsx')
  })

  it('usa a data local, não UTC, à noite no horário do navegador', async () => {
    vi.setSystemTime(new Date(2026, 9, 2, 23, 30))
    await exportTabelaToExcel('Loanda', buildDiscountRecords([pair({})]), {})
    expect(lastDownload().fileName).toBe('Loanda-2026-10-02.xlsx')
  })

  it('troca caracteres inválidos em nome de arquivo por "-"', async () => {
    await exportTabelaToExcel('A/B:C', buildDiscountRecords([pair({ city: 'A/B:C' })]), {})
    expect(lastDownload().fileName).toBe('Maringá — A-B-C-2026-10-02.xlsx')
  })

  it('gera uma única aba só com a tabela pedida e os ajustes aplicados', async () => {
    const records = buildDiscountRecords([
      pair({ city: 'Loanda', categoryCode: 1, fidelityPercentage: 20, limitPercentage: 15 }),
      pair({ city: 'Sarandi', categoryCode: 1 }),
    ])
    const adjustments: Record<string, Adjustment> = { 'Loanda::1': { fidelity: 12, limit: null } }

    await exportTabelaToExcel('Loanda', records, adjustments)

    const { workbook } = lastDownload()
    expect(workbook.SheetNames).toEqual(['Loanda'])
    expect(XLSX.utils.sheet_to_json(workbook.Sheets.Loanda)).toEqual([
      { Código: 1, 'Descrição da categoria': 'GENERICOS', '% Desc. padrão': 12, '% Desc. Limite': 15 },
    ])
  })
})

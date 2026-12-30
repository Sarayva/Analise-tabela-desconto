import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as XLSX from 'xlsx'
import type { Tabela } from '../../domain/resolveTabelas'
import { downloadWorkbook } from '../downloadWorkbook'
import { exportTabelaReports } from '../exportTabelaReports'

// Sem o mock, XLSX.writeFile gravaria um arquivo de verdade no disco durante o teste.
vi.mock('../downloadWorkbook', () => ({ downloadWorkbook: vi.fn() }))
const downloadWorkbookMock = vi.mocked(downloadWorkbook)

const titles = { fidelity: null, limit: null, stores: null }
const tabelas: Tabela[] = [
  { name: 'Loanda', fidelityCode: 2225, limitCode: 2226, titles },
  { name: 'Flex', fidelityCode: 2446, limitCode: null, titles },
]
const loanda = { tabela: 'Loanda', rows: [[418, 'ANALGESICO', 12.5, 20, 'Fidelidade']] }
const flex = { tabela: 'Flex', rows: [[530, 'SIMILAR', 5, null, 'Fidelidade']] }

/** Grava e lê de volta, para conferir o que o Excel vai receber. */
function lastFile() {
  const [workbook, fileName] = downloadWorkbookMock.mock.calls.at(-1)!
  const content = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
  return { fileName, workbook: XLSX.read(content, { type: 'array', cellNF: true }) }
}

describe('exportTabelaReports', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 30, 10, 0))
    downloadWorkbookMock.mockClear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('faz uma aba por tabela, com o nome e os códigos em cima das categorias', async () => {
    await exportTabelaReports('ajustes', [loanda, flex], tabelas)
    const { workbook, fileName } = lastFile()

    expect(fileName).toBe('ajustes-2026-12-30.xlsx')
    expect(workbook.SheetNames).toEqual(['Loanda', 'Maringá — Flex'])
    expect(XLSX.utils.sheet_to_json(workbook.Sheets.Loanda, { header: 1, blankrows: true })).toEqual([
      ['Loanda'],
      ['Cód. Fidelidade: 2225  |  Cód. Limite: 2226'],
      [],
      ['Código', 'Categoria', 'Fidelidade', 'Limite', 'Onde mudou'],
      [418, 'ANALGESICO', 12.5, 20, 'Fidelidade'],
    ])
  })

  it('mostra um traço no código que a tabela não tem', async () => {
    await exportTabelaReports('ajustes', [loanda, flex], tabelas)
    expect(lastFile().workbook.Sheets['Maringá — Flex'].A2.v).toBe('Cód. Fidelidade: 2446  |  Cód. Limite: —')
  })

  it('guarda o percentual como número e mostra com o sinal de %', async () => {
    await exportTabelaReports('ajustes', [loanda], tabelas)
    const cell = lastFile().workbook.Sheets.Loanda.C5
    expect(cell).toMatchObject({ t: 'n', v: 12.5, w: '12.5%' })
  })

  it('com uma tabela só, põe o nome dela no arquivo', async () => {
    await exportTabelaReports('antes-e-depois', [{ tabela: 'Flex', rows: [] }], tabelas)
    expect(lastFile().fileName).toBe('antes-e-depois-Maringá — Flex-2026-12-30.xlsx')
  })
})

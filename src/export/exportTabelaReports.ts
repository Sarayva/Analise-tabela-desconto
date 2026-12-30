import type { WorkSheet } from 'xlsx'
import type { Tabela } from '../domain/resolveTabelas'
import { tabelaDisplayLabel } from '../domain/tabelaDisplayLabel'
import { REPORT_COLUMNS, type ReportColumn, type ReportKind, type TabelaReport } from './buildTabelaReports'
import { sanitizeSheetName } from './buildExportWorkbook'
import { downloadWorkbook } from './downloadWorkbook'
import { fileDateStamp } from './fileDateStamp'

const FILE_NAME: Record<ReportKind, string> = {
  corrigidas: 'tabelas-corrigidas',
  ajustes: 'ajustes',
  'antes-e-depois': 'antes-e-depois',
  pendencias: 'o-que-esta-errado',
}

const NUMBER_FORMAT: Record<NonNullable<ReportColumn['format']>, string> = {
  percentual: '0.0#"%"',
  diferenca: '+0.0#;-0.0#;0.0',
}

/** Título, códigos e uma linha em branco vêm antes do cabeçalho das colunas. */
const HEADER_ROW_INDEX = 3

/** Baixa um .xlsx com uma aba por tabela: nome e códigos da tabela em cima, as categorias dela embaixo. */
export async function exportTabelaReports(
  kind: ReportKind,
  reports: TabelaReport[],
  tabelas: Tabela[],
): Promise<void> {
  const XLSX = await import('xlsx')
  const columns = REPORT_COLUMNS[kind]
  const workbook = XLSX.utils.book_new()

  for (const { tabela, rows } of reports) {
    const label = tabelaDisplayLabel(tabela)
    const sheet = XLSX.utils.aoa_to_sheet([
      [label],
      [describeCodes(tabelas.find(({ name }) => name === tabela))],
      [],
      columns.map(({ header }) => header),
      ...rows,
    ])
    sheet['!cols'] = columns.map(({ width }) => ({ wch: width }))
    sheet['!autofilter'] = {
      ref: XLSX.utils.encode_range(
        { r: HEADER_ROW_INDEX, c: 0 },
        { r: HEADER_ROW_INDEX + rows.length, c: columns.length - 1 },
      ),
    }
    formatNumbers(sheet, columns, rows.length, XLSX.utils.encode_cell)
    XLSX.utils.book_append_sheet(workbook, sheet, sanitizeSheetName(label))
  }

  await downloadWorkbook(workbook, buildFileName(kind, reports))
}

/** Um traço no lugar do código que não existe: a tabela pode estar só em uma das abas da planilha. */
function describeCodes(tabela: Tabela | undefined): string {
  return `Cód. Fidelidade: ${tabela?.fidelityCode ?? '—'}  |  Cód. Limite: ${tabela?.limitCode ?? '—'}`
}

function formatNumbers(
  sheet: WorkSheet,
  columns: ReportColumn[],
  rowCount: number,
  encodeCell: (cell: { r: number; c: number }) => string,
): void {
  columns.forEach(({ format }, column) => {
    if (!format) return
    for (let row = 1; row <= rowCount; row += 1) {
      const cell = sheet[encodeCell({ r: HEADER_ROW_INDEX + row, c: column })]
      if (cell) cell.z = NUMBER_FORMAT[format]
    }
  })
}

/** Com uma tabela só, o nome dela vai no arquivo. */
function buildFileName(kind: ReportKind, reports: TabelaReport[]): string {
  const tabela = reports.length === 1 ? `-${tabelaDisplayLabel(reports[0].tabela).replace(/[\\/:*?"<>|]/g, '-')}` : ''
  return `${FILE_NAME[kind]}${tabela}-${fileDateStamp()}.xlsx`
}

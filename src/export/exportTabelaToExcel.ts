import { tabelaDisplayLabel } from '../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord } from '../domain/types'
import { buildExportWorkbook } from './buildExportWorkbook'
import { buildTabelaCompletaExportRows } from './buildExportRows'
import { downloadWorkbook } from './downloadWorkbook'

/** Exporta a tabela completa de uma cidade/tabela (todas as categorias, com ajustes aplicados) — pronta pra substituir a planilha de referência. */
export async function exportTabelaToExcel(
  tabela: string,
  allRecords: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
): Promise<void> {
  const rows = buildTabelaCompletaExportRows(tabela, allRecords, adjustments)
  const workbook = await buildExportWorkbook([{ name: tabelaDisplayLabel(tabela), rows }])
  await downloadWorkbook(workbook, `${sanitizeFileName(tabelaDisplayLabel(tabela))}-${todayStamp()}.xlsx`)
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '-')
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

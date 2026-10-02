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

/** Data local (AAAA-MM-DD) — toISOString() usaria UTC e viraria o dia após as 21h no Brasil. */
function todayStamp(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

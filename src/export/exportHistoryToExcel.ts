import type { AdjustmentHistoryEvent } from '../domain/types'
import { buildExportWorkbook } from './buildExportWorkbook'
import { buildHistoryExportRows } from './buildHistoryExportRows'
import { downloadWorkbook } from './downloadWorkbook'
import { fileDateStamp } from './fileDateStamp'

/** Exporta o histórico de ajustes inteiro (quem alterou o quê e quando) em um .xlsx. */
export async function exportHistoryToExcel(
  history: AdjustmentHistoryEvent[],
  categoryDescriptions: ReadonlyMap<string, string>,
): Promise<void> {
  const rows = buildHistoryExportRows(history, categoryDescriptions)
  const workbook = await buildExportWorkbook([{ name: 'Histórico de ajustes', rows }])
  await downloadWorkbook(workbook, `historico-ajustes-${fileDateStamp()}.xlsx`)
}

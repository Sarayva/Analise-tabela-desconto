import type { ParsedPlanilha } from '../data/parsePlanilha'
import { PLANILHA_SHEET_NAME } from '../config/fileFormat'
import { normalizeCityName } from '../domain/normalizeCityName'
import type { Adjustment, SourceFile } from '../domain/types'
import { buildPlanilhaEdits } from './buildPlanilhaEdits'
import { downloadFile } from './downloadFile'
import { fileDateStamp } from './fileDateStamp'
import { type CellEdit, patchXlsx } from './patchXlsx'

/** Baixa uma cópia da planilha enviada, no mesmo formato, com os ajustes no lugar dos valores originais. */
export async function exportPlanilhaToExcel(
  file: File,
  planilha: ParsedPlanilha,
  adjustments: Record<string, Adjustment>,
): Promise<void> {
  const edits = buildPlanilhaEdits(planilha.blocks, adjustments)
  const editsBySheet = new Map<string, CellEdit[]>(
    (['fidelidade', 'limite'] as SourceFile[]).map((source) => [
      findSheetName(planilha.sheetNames, PLANILHA_SHEET_NAME[source]),
      edits[source],
    ]),
  )
  const content = await patchXlsx(await file.arrayBuffer(), editsBySheet)
  downloadFile(content, buildFileName(file.name))
}

/** O nome da aba como está no arquivo, que pode variar em maiúsculas e acentos. */
function findSheetName(sheetNames: string[], name: string): string {
  return sheetNames.find((candidate) => normalizeCityName(candidate) === normalizeCityName(name)) ?? name
}

/** "TABELAS.xlsx" vira "TABELAS-2026-12-29.xlsx"; uma data que já estava no nome é trocada, não acumulada. */
export function buildFileName(originalName: string): string {
  const baseName = originalName.replace(/\.xlsx$/i, '').replace(/-\d{4}-\d{2}-\d{2}( \(\d+\))?$/, '')
  return `${baseName}-${fileDateStamp()}.xlsx`
}

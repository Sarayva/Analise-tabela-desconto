import type { PlanilhaBlock } from '../data/parsePlanilha'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import type { Adjustment, SourceFile } from '../domain/types'
import type { CellEdit } from './patchXlsx'

/**
 * Traduz os ajustes em células a alterar na planilha original.
 *
 * O "% Desc. máx." acompanha o "% Desc. padrão" quando os dois eram iguais,
 * que é a regra na planilha; quando já eram diferentes, fica como está.
 */
export function buildPlanilhaEdits(
  blocks: Record<SourceFile, PlanilhaBlock[]>,
  adjustments: Record<string, Adjustment>,
): Record<SourceFile, CellEdit[]> {
  const descriptionByCode = collectCategories([...blocks.fidelidade, ...blocks.limite])
  return {
    fidelidade: blocks.fidelidade.flatMap((block) =>
      editBlock(block, descriptionByCode, (code) => adjustments[adjustmentKey(block.tabela, code)]?.fidelity),
    ),
    limite: blocks.limite.flatMap((block) =>
      editBlock(block, descriptionByCode, (code) => adjustments[adjustmentKey(block.tabela, code)]?.limit),
    ),
  }
}

/** Todas as categorias da planilha, com a descrição da primeira tabela em que aparecem. */
function collectCategories(blocks: PlanilhaBlock[]): Map<number, string> {
  const descriptionByCode = new Map<number, string>()
  for (const { categoryCode, categoryDescription } of blocks.flatMap((block) => block.rows)) {
    if (!descriptionByCode.has(categoryCode)) descriptionByCode.set(categoryCode, categoryDescription)
  }
  return descriptionByCode
}

function editBlock(
  block: PlanilhaBlock,
  descriptionByCode: Map<number, string>,
  getAdjustedValue: (categoryCode: number) => number | null | undefined,
): CellEdit[] {
  const { columns } = block
  const edits: CellEdit[] = []

  for (const row of block.rows) {
    const value = getAdjustedValue(row.categoryCode) ?? null
    if (value === null || value === row.percentage) continue
    edits.push({ row: row.rowIndex, column: columns.percentage, value })
    if (columns.maxPercentage !== null && row.maxPercentage === row.percentage) {
      edits.push({ row: row.rowIndex, column: columns.maxPercentage, value })
    }
  }

  // Categoria que faltava nesta tabela e recebeu um valor: entra no fim dela.
  const existingCodes = new Set(block.rows.map((row) => row.categoryCode))
  let nextRow = block.lastRowIndex + 1
  for (const [categoryCode, categoryDescription] of descriptionByCode) {
    if (existingCodes.has(categoryCode)) continue
    const value = getAdjustedValue(categoryCode) ?? null
    if (value === null) continue
    edits.push(
      { row: nextRow, column: columns.categoryCode, value: categoryCode },
      { row: nextRow, column: columns.categoryDescription, value: categoryDescription },
      { row: nextRow, column: columns.percentage, value },
    )
    if (columns.maxPercentage !== null) edits.push({ row: nextRow, column: columns.maxPercentage, value })
    nextRow += 1
  }

  return edits
}

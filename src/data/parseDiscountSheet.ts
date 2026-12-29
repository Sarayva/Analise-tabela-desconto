import {
  CATEGORY_CODE_HEADERS,
  CATEGORY_DESCRIPTION_HEADERS,
  MAX_PERCENTAGE_HEADERS,
  PERCENTAGE_HEADERS,
  PERCENTAGE_LABEL,
} from '../config/columnAliases'
import { PLANILHA_SHEET_NAME } from '../config/fileFormat'
import { err, ok, type Result } from '../domain/result'
import type { SourceFile } from '../domain/types'
import { findHeaderColumn } from './findHeaderColumn'
import type { PlanilhaStructureError } from './parsePlanilha'
import { parseNumericCell, parseTextCell } from './parseNumericCell'

export interface DiscountBlockRow {
  /** Posição na aba, contando do zero (linha 1 do Excel = 0). */
  rowIndex: number
  categoryCode: number
  categoryDescription: string
  percentage: number
  /** "% Desc. máx.", que só existe na aba FIDELIDADE. */
  maxPercentage: number | null
}

/** Uma tabela de desconto dentro da aba: as tabelas ficam lado a lado, cada uma com o próprio título e cabeçalho. */
export interface DiscountBlock {
  /** Código da tabela, do título "2225 - LOANDA". */
  code: number
  title: string
  columns: { categoryCode: number; categoryDescription: number; percentage: number; maxPercentage: number | null }
  rows: DiscountBlockRow[]
  /** Linhas preenchidas pela metade, que não entram na análise. */
  skippedRowCount: number
  /** Última linha preenchida: uma categoria nova entra logo abaixo dela. */
  lastRowIndex: number
}

/** O cabeçalho fica logo abaixo dos títulos; procurar só no começo evita confundir com uma linha de dados. */
const MAX_HEADER_ROW_INDEX = 9

const TABELA_TITLE = /^(\d+)\s*[-–—]\s*(.+)$/

/** Lê as tabelas lado a lado de uma aba de desconto (FIDELIDADE ou LIMITE). */
export function parseDiscountSheet(
  rows: unknown[][],
  source: SourceFile,
): Result<DiscountBlock[], PlanilhaStructureError> {
  const sheetName = PLANILHA_SHEET_NAME[source]

  const headerRowIndex = rows.findIndex(
    (row, index) => index <= MAX_HEADER_ROW_INDEX && findHeaderColumn(row, CATEGORY_CODE_HEADERS) !== null,
  )
  if (headerRowIndex === -1) {
    return err({
      code: 'coluna_ausente',
      message: `A aba ${sheetName} não tem a coluna "Código". Cada tabela precisa das colunas "Código", "Descrição da categoria" e "${PERCENTAGE_LABEL[source]}".`,
    })
  }

  const headerRow = rows[headerRowIndex]
  const titleRow = rows[headerRowIndex - 1] ?? []
  const blocks: DiscountBlock[] = []

  let start = findHeaderColumn(headerRow, CATEGORY_CODE_HEADERS)
  while (start !== null) {
    const next = findHeaderColumn(headerRow, CATEGORY_CODE_HEADERS, start + 1)
    const end = next ?? Math.max(headerRow.length, titleRow.length)

    const block = parseBlock(rows, { headerRowIndex, start, end }, source)
    if (!block.ok) return block
    if (blocks.some(({ code }) => code === block.value.code)) {
      return err({
        code: 'tabela_repetida',
        message: `A aba ${sheetName} tem duas tabelas com o código ${block.value.code}. Cada tabela precisa de um código próprio.`,
      })
    }
    blocks.push(block.value)
    start = next
  }

  return ok(blocks)
}

function parseBlock(
  rows: unknown[][],
  { headerRowIndex, start, end }: { headerRowIndex: number; start: number; end: number },
  source: SourceFile,
): Result<DiscountBlock, PlanilhaStructureError> {
  const sheetName = PLANILHA_SHEET_NAME[source]
  const headerRow = rows[headerRowIndex]
  const titleText = (rows[headerRowIndex - 1] ?? []).slice(start, end).map(parseTextCell).find((text) => text !== null)
  const title = titleText?.match(TABELA_TITLE)
  if (!title) {
    return err({
      code: 'titulo_invalido',
      message: titleText
        ? `Na aba ${sheetName}, o título "${titleText}" não está no formato "2225 - LOANDA" (código, traço e nome).`
        : `Na aba ${sheetName}, há uma tabela sem título na coluna ${columnLetter(start)}. O título fica na linha acima do cabeçalho, no formato "2225 - LOANDA".`,
    })
  }

  const descriptionColumn = findHeaderColumn(headerRow, CATEGORY_DESCRIPTION_HEADERS, start, end)
  const percentageColumn = findHeaderColumn(headerRow, PERCENTAGE_HEADERS[source], start, end)
  if (descriptionColumn === null || percentageColumn === null) {
    const missing = descriptionColumn === null ? 'Descrição da categoria' : PERCENTAGE_LABEL[source]
    return err({
      code: 'coluna_ausente',
      message: `Na aba ${sheetName}, a tabela "${titleText}" não tem a coluna "${missing}".`,
    })
  }
  const maxColumn = source === 'fidelidade' ? findHeaderColumn(headerRow, MAX_PERCENTAGE_HEADERS, start, end) : null

  const block: DiscountBlock = {
    code: Number(title[1]),
    title: title[2].trim(),
    columns: {
      categoryCode: start,
      categoryDescription: descriptionColumn,
      percentage: percentageColumn,
      maxPercentage: maxColumn,
    },
    rows: [],
    skippedRowCount: 0,
    lastRowIndex: headerRowIndex,
  }

  for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const cells = rows[rowIndex]
    // As tabelas têm tamanhos diferentes: abaixo do fim das menores não há nada a ler.
    const isBlank = cells.slice(start, end).every((cell) => parseTextCell(cell) === null)
    if (isBlank) continue
    block.lastRowIndex = rowIndex

    const categoryCode = parseNumericCell(cells[start])
    const categoryDescription = parseTextCell(cells[descriptionColumn])
    const percentage = parseNumericCell(cells[percentageColumn])
    if (categoryCode === null || categoryDescription === null || percentage === null) {
      block.skippedRowCount += 1
      continue
    }

    block.rows.push({
      rowIndex,
      categoryCode,
      categoryDescription,
      percentage,
      maxPercentage: maxColumn === null ? null : parseNumericCell(cells[maxColumn]),
    })
  }

  return ok(block)
}

/** Letra da coluna no Excel: 0 = A, 26 = AA. */
function columnLetter(column: number): string {
  const letter = String.fromCharCode(65 + (column % 26))
  return column < 26 ? letter : columnLetter(Math.floor(column / 26) - 1) + letter
}

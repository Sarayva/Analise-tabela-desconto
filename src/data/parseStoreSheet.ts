import {
  STORE_CODE_HEADERS,
  STORE_FIDELITY_CODE_HEADERS,
  STORE_LIMIT_CODE_HEADERS,
  STORE_NAME_HEADERS,
  STORE_TABELA_HEADERS,
} from '../config/columnAliases'
import { PLANILHA_SHEET_NAME } from '../config/fileFormat'
import { err, ok, type Result } from '../domain/result'
import type { StoreRow } from '../domain/types'
import { findHeaderColumn } from './findHeaderColumn'
import type { PlanilhaStructureError } from './parsePlanilha'
import { parseNumericCell, parseTextCell } from './parseNumericCell'

export interface ParsedStoreSheet {
  rows: StoreRow[]
  /** Linhas preenchidas pela metade: a loja não entra na análise. */
  skippedRowCount: number
}

/**
 * Lê de que tabela é cada loja. A aba tem ao lado um resumo por tabela, com
 * cabeçalhos iguais ("Tabela", "Cód. Fidelidade"...): por isso vale sempre a
 * primeira coluna de cada nome a partir de "Loja".
 */
export function parseStoreSheet(rows: unknown[][]): Result<ParsedStoreSheet, PlanilhaStructureError> {
  const headerRowIndex = rows.findIndex((row) => findHeaderColumn(row, STORE_CODE_HEADERS) !== null)
  const headerRow = rows[headerRowIndex] ?? []
  const start = findHeaderColumn(headerRow, STORE_CODE_HEADERS) ?? 0

  const required = [
    { label: 'Loja', column: findHeaderColumn(headerRow, STORE_CODE_HEADERS) },
    { label: 'Tabela', column: findHeaderColumn(headerRow, STORE_TABELA_HEADERS, start) },
    { label: 'Cód. Fidelidade', column: findHeaderColumn(headerRow, STORE_FIDELITY_CODE_HEADERS, start) },
    { label: 'Cód. Limite', column: findHeaderColumn(headerRow, STORE_LIMIT_CODE_HEADERS, start) },
  ]
  const missing = required.find(({ column }) => column === null)
  if (missing) {
    return err({
      code: 'coluna_ausente',
      message: `A aba ${PLANILHA_SHEET_NAME.lojas} não tem a coluna "${missing.label}". Ela precisa de "Loja", "Tabela", "Cód. Fidelidade" e "Cód. Limite".`,
    })
  }
  const [codeColumn, tabelaColumn, fidelityColumn, limitColumn] = required.map(({ column }) => column as number)
  const nameColumn = findHeaderColumn(headerRow, STORE_NAME_HEADERS, start)

  const stores: StoreRow[] = []
  let skippedRowCount = 0

  for (const row of rows.slice(headerRowIndex + 1)) {
    const cells = [codeColumn, tabelaColumn, fidelityColumn, limitColumn].map((column) => row[column])
    if (cells.every((cell) => parseTextCell(cell) === null)) continue

    const storeCode = parseNumericCell(cells[0])
    const tabelaName = parseTextCell(cells[1])
    const fidelityCode = parseNumericCell(cells[2])
    const limitCode = parseNumericCell(cells[3])
    if (storeCode === null || tabelaName === null || fidelityCode === null || limitCode === null) {
      skippedRowCount += 1
      continue
    }

    const storeName = nameColumn === null ? null : parseTextCell(row[nameColumn])
    stores.push({ storeCode, storeName, tabelaName, fidelityCode, limitCode })
  }

  return ok({ rows: stores, skippedRowCount })
}

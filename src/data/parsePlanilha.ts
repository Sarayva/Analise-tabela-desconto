import { PLANILHA_SHEET_NAME } from '../config/fileFormat'
import { normalizeCityName } from '../domain/normalizeCityName'
import { resolveTabelas, type Tabela } from '../domain/resolveTabelas'
import { err, ok, type Result } from '../domain/result'
import type { DiscountEntry, SourceFile, StoreTabela } from '../domain/types'
import { parseDiscountSheet, type DiscountBlock } from './parseDiscountSheet'
import { parseStoreSheet } from './parseStoreSheet'
import type { SheetGrid } from './sheetGrid'

export interface PlanilhaStructureError {
  code: 'aba_ausente' | 'coluna_ausente' | 'titulo_invalido' | 'tabela_repetida' | 'sem_dados'
  message: string
}

/** Uma tabela da planilha já ligada ao nome usado no painel. Guarda as posições, que a exportação usa para gravar os ajustes. */
export interface PlanilhaBlock extends DiscountBlock {
  tabela: string
}

export interface ParsedPlanilha {
  /** Abas do arquivo, com a grafia original. */
  sheetNames: string[]
  tabelas: Tabela[]
  stores: StoreTabela[]
  /** Lojas em mais de uma linha da aba LOJAS. Vale a primeira. */
  repeatedStoreCodes: number[]
  blocks: Record<SourceFile, PlanilhaBlock[]>
  entries: Record<SourceFile, DiscountEntry[]>
  skippedRows: Record<SourceFile | 'lojas', number>
}

/** Interpreta a planilha de descontos: abas FIDELIDADE, LIMITE e LOJAS. */
export function parsePlanilha(sheets: SheetGrid[]): Result<ParsedPlanilha, PlanilhaStructureError> {
  const rowsBySheet = new Map(sheets.map(({ sheetName, rows }) => [normalizeCityName(sheetName), rows]))
  const findRows = (name: string) => rowsBySheet.get(normalizeCityName(name))

  const missingSheets = Object.values(PLANILHA_SHEET_NAME).filter((name) => !findRows(name))
  if (missingSheets.length > 0) {
    return err({
      code: 'aba_ausente',
      message: `Não encontrei ${missingSheets.length === 1 ? 'a aba' : 'as abas'} ${new Intl.ListFormat('pt-BR').format(missingSheets)}. A planilha precisa ter as três: FIDELIDADE, LIMITE e LOJAS. Abas encontradas: ${sheets.map(({ sheetName }) => sheetName).join(', ')}.`,
    })
  }

  const fidelity = parseDiscountSheet(findRows(PLANILHA_SHEET_NAME.fidelidade) ?? [], 'fidelidade')
  if (!fidelity.ok) return fidelity
  const limit = parseDiscountSheet(findRows(PLANILHA_SHEET_NAME.limite) ?? [], 'limite')
  if (!limit.ok) return limit
  const stores = parseStoreSheet(findRows(PLANILHA_SHEET_NAME.lojas) ?? [])
  if (!stores.ok) return stores

  for (const [source, blocks] of [['fidelidade', fidelity.value], ['limite', limit.value]] as const) {
    if (blocks.every((block) => block.rows.length === 0)) {
      return err({
        code: 'sem_dados',
        message: `A aba ${PLANILHA_SHEET_NAME[source]} não tem nenhuma linha com código, categoria e percentual.`,
      })
    }
  }

  const resolved = resolveTabelas(fidelity.value, limit.value, stores.value.rows)
  const nameByFidelityCode = new Map(resolved.tabelas.map((tabela) => [tabela.fidelityCode, tabela.name]))
  const nameByLimitCode = new Map(resolved.tabelas.map((tabela) => [tabela.limitCode, tabela.name]))

  // `resolveTabelas` devolve uma tabela para cada bloco, então o nome sempre existe.
  const blocks: ParsedPlanilha['blocks'] = {
    fidelidade: fidelity.value.map((block) => ({ ...block, tabela: nameByFidelityCode.get(block.code)! })),
    limite: limit.value.map((block) => ({ ...block, tabela: nameByLimitCode.get(block.code)! })),
  }

  return ok({
    ...resolved,
    sheetNames: sheets.map(({ sheetName }) => sheetName),
    blocks,
    entries: { fidelidade: toEntries(blocks.fidelidade, 'fidelidade'), limite: toEntries(blocks.limite, 'limite') },
    skippedRows: {
      fidelidade: countSkippedRows(blocks.fidelidade),
      limite: countSkippedRows(blocks.limite),
      lojas: stores.value.skippedRowCount,
    },
  })
}

function toEntries(blocks: PlanilhaBlock[], source: SourceFile): DiscountEntry[] {
  return blocks.flatMap((block) =>
    block.rows.map(({ categoryCode, categoryDescription, percentage, maxPercentage }) => ({
      city: block.tabela,
      categoryCode,
      categoryDescription,
      percentage,
      maxPercentage,
      source,
    })),
  )
}

function countSkippedRows(blocks: PlanilhaBlock[]): number {
  return blocks.reduce((total, block) => total + block.skippedRowCount, 0)
}

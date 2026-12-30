import { analyzeMissingCategories } from '../domain/analyzeMissingCategories'
import type { AdjustedRecords, RecordChange } from '../domain/applyAdjustments'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import { compareTabelas } from '../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../domain/types'

/**
 * O que pode ser exportado com uma aba por tabela:
 * - `corrigidas`: todas as categorias, com os valores em vigor;
 * - `ajustes`: só o que foi ajustado, com o valor novo;
 * - `antes-e-depois`: só o que foi ajustado, com o valor antigo e o novo;
 * - `pendencias`: o que ainda precisa de correção.
 */
export type ReportKind = 'corrigidas' | 'ajustes' | 'antes-e-depois' | 'pendencias'

export interface ReportColumn {
  header: string
  /** Largura no Excel, em caracteres. */
  width: number
  /** Como o Excel mostra o número. O valor na célula continua sendo o número puro. */
  format?: 'percentual' | 'diferenca'
}

type ReportCell = string | number | null

export interface TabelaReport {
  /** `DiscountRecord.city`. */
  tabela: string
  /** Na ordem de `REPORT_COLUMNS`. */
  rows: ReportCell[][]
}

const CODE: ReportColumn = { header: 'Código', width: 9 }
const DESCRIPTION: ReportColumn = { header: 'Categoria', width: 52 }
const percentage = (header: string): ReportColumn => ({ header, width: 18, format: 'percentual' })
const difference = (header: string): ReportColumn => ({ header, width: 24, format: 'diferenca' })

export const REPORT_COLUMNS: Record<ReportKind, ReportColumn[]> = {
  corrigidas: [CODE, DESCRIPTION, percentage('Fidelidade'), percentage('Limite')],
  ajustes: [
    CODE,
    DESCRIPTION,
    percentage('Fidelidade'),
    percentage('Limite'),
    { header: 'Onde mudou', width: 22 },
  ],
  'antes-e-depois': [
    CODE,
    DESCRIPTION,
    percentage('Fidelidade antes'),
    percentage('Fidelidade depois'),
    difference('Diferença Fidelidade (p.p.)'),
    percentage('Limite antes'),
    percentage('Limite depois'),
    difference('Diferença Limite (p.p.)'),
    { header: 'O que mudou', width: 34 },
  ],
  pendencias: [
    CODE,
    DESCRIPTION,
    percentage('Fidelidade'),
    percentage('Limite'),
    difference('GAP (p.p.)'),
    { header: 'Problema', width: 34 },
  ],
}

/** Uma entrada por tabela que tem algo a mostrar, em ordem alfabética. */
export function buildTabelaReports(kind: ReportKind, { records, changes }: AdjustedRecords): TabelaReport[] {
  switch (kind) {
    case 'corrigidas':
      return groupByTabela([...records].sort(byDescription), (record) => record.city, buildCurrentRow)
    case 'ajustes':
      return groupByTabela(
        sortChanges(changes),
        ({ after }) => after.city,
        (change) => [...buildCurrentRow(change.after), describeChangedSides(change)],
      )
    case 'antes-e-depois':
      return groupByTabela(sortChanges(changes), ({ after }) => after.city, buildBeforeAndAfterRow)
    case 'pendencias':
      return groupByTabela(
        listPendencies(records),
        ({ tabela }) => tabela,
        ({ row }) => row,
      )
  }
}

function groupByTabela<T>(
  items: T[],
  getTabela: (item: T) => string,
  buildRow: (item: T) => ReportCell[],
): TabelaReport[] {
  const rowsByTabela = new Map<string, ReportCell[][]>()
  for (const item of items) {
    const tabela = getTabela(item)
    const rows = rowsByTabela.get(tabela) ?? []
    rows.push(buildRow(item))
    rowsByTabela.set(tabela, rows)
  }
  return Array.from(rowsByTabela, ([tabela, rows]) => ({ tabela, rows })).sort((a, b) =>
    compareTabelas(a.tabela, b.tabela),
  )
}

function byDescription(a: DiscountRecord, b: DiscountRecord): number {
  return a.categoryDescription.localeCompare(b.categoryDescription, 'pt-BR') || a.categoryCode - b.categoryCode
}

function sortChanges(changes: RecordChange[]): RecordChange[] {
  return [...changes].sort((a, b) => byDescription(a.after, b.after))
}

function buildCurrentRow(record: DiscountRecord): ReportCell[] {
  return [record.categoryCode, record.categoryDescription, record.fidelityPercentage, record.limitPercentage]
}

function describeChangedSides({ before, after }: RecordChange): string {
  const sides = []
  if (before.fidelityPercentage !== after.fidelityPercentage) sides.push('Fidelidade')
  if (before.limitPercentage !== after.limitPercentage) sides.push('Limite')
  return sides.join(' e ')
}

function buildBeforeAndAfterRow({ before, after }: RecordChange): ReportCell[] {
  return [
    after.categoryCode,
    after.categoryDescription,
    before.fidelityPercentage,
    after.fidelityPercentage,
    subtract(after.fidelityPercentage, before.fidelityPercentage),
    before.limitPercentage,
    after.limitPercentage,
    subtract(after.limitPercentage, before.limitPercentage),
    describeChange({ before, after }),
  ]
}

/** Um ajuste que deixou a linha errada precisa aparecer para quem confere, antes de qualquer outra coisa. */
function describeChange({ before, after }: RecordChange): string {
  if (after.situation === 'inconsistencia') return 'Fidelidade maior que o Limite'
  if (before.situation === 'inconsistencia') return 'Corrigido'
  const wasFilled =
    (before.fidelityPercentage === null && after.fidelityPercentage !== null) ||
    (before.limitPercentage === null && after.limitPercentage !== null)
  return wasFilled ? 'Preenchido' : 'Alterado'
}

/** Duas casas bastam para um percentual e tiram o resto da conta binária (0,1 - 0,3 = -0,19999...). */
function subtract(value: number | null, other: number | null): number | null {
  return value === null || other === null ? null : Math.round((value - other) * 100) / 100
}

/** Primeiro a Fidelidade maior que o Limite, da pior para a melhor; depois as categorias que faltam. */
function listPendencies(records: DiscountRecord[]): { tabela: string; row: ReportCell[] }[] {
  const inconsistencies = records
    .filter((record) => record.situation === 'inconsistencia')
    .sort((a, b) => (a.gap ?? 0) - (b.gap ?? 0) || byDescription(a, b))
    .map((record) => ({
      tabela: record.city,
      row: [
        ...buildCurrentRow(record),
        subtract(record.limitPercentage, record.fidelityPercentage),
        'Fidelidade maior que o Limite',
      ],
    }))

  const recordByKey = new Map(records.map((record) => [adjustmentKey(record.city, record.categoryCode), record]))
  const absences = analyzeMissingCategories(records, {})
    .incompleteCategories.sort((a, b) => a.description.localeCompare(b.description, 'pt-BR'))
    .flatMap(({ code, description, fidelity, limit }) =>
      Array.from(new Set([...fidelity.missingIn, ...limit.missingIn]), (tabela) => {
        const record = recordByKey.get(adjustmentKey(tabela, code))
        const missingSides = [
          fidelity.missingIn.includes(tabela) && 'na Fidelidade',
          limit.missingIn.includes(tabela) && 'no Limite',
        ].filter(Boolean)
        return {
          tabela,
          row: [
            code,
            description,
            record?.fidelityPercentage ?? null,
            record?.limitPercentage ?? null,
            null,
            `Falta ${missingSides.join(' e ')}`,
          ],
        }
      }),
    )

  return [...inconsistencies, ...absences]
}

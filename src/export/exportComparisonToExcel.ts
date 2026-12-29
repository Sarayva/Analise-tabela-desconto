import type { ComparedCategory, TabelaComparison } from '../domain/buildTabelaComparison'
import { tabelaDisplayLabel } from '../domain/tabelaDisplayLabel'
import type { SourceFile } from '../domain/types'
import { buildExportWorkbook } from './buildExportWorkbook'
import { downloadWorkbook } from './downloadWorkbook'
import { fileDateStamp } from './fileDateStamp'

const SIDE_LABEL: Record<SourceFile, string> = { fidelidade: 'Fidelidade', limite: 'Limite' }

export interface ComparisonExportInput {
  comparison: TabelaComparison
  /** As linhas que estão na tela, já filtradas e ordenadas. */
  categories: ComparedCategory[]
  /** Na ordem das colunas da tela, que é a de `ComparedCategory.values`. */
  tabelas: string[]
  side: SourceFile
}

/** Exporta a comparação que está na tela: as categorias numa aba e a média de cada tabela na outra. */
export async function exportComparisonToExcel({
  comparison,
  categories,
  tabelas,
  side,
}: ComparisonExportInput): Promise<void> {
  const workbook = await buildExportWorkbook([
    { name: `Comparação ${SIDE_LABEL[side]}`, rows: buildComparisonRows(categories, tabelas, side) },
    {
      name: 'Média por tabela',
      rows: comparison.tabelas.map(({ tabela, average, leadCount }) => ({
        Tabela: tabelaDisplayLabel(tabela),
        [`Média de ${SIDE_LABEL[side]} (%)`]: average,
        'Maior desconto em (categorias)': leadCount,
        'Categorias em comum': comparison.categories.length,
      })),
    },
  ])
  await downloadWorkbook(workbook, `comparacao-${side}-${fileDateStamp()}.xlsx`)
}

export function buildComparisonRows(
  categories: ComparedCategory[],
  tabelas: string[],
  side: SourceFile,
): Record<string, unknown>[] {
  return categories.map(({ code, description, values, highestIn, difference }) => ({
    Código: code,
    Categoria: description,
    ...Object.fromEntries(
      tabelas.map((tabela, index) => [`${tabelaDisplayLabel(tabela)} - ${SIDE_LABEL[side]} (%)`, values[index]]),
    ),
    'Diferença (p.p.)': difference,
    'Maior desconto': highestIn.length === 0 ? 'Iguais' : highestIn.map(tabelaDisplayLabel).join(', '),
  }))
}

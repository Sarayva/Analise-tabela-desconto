import { SOURCE_FILE_LABEL } from '../../config/fileFormat'
import type { ParsedFile } from '../../data/parseDiscountFile'
import type { SourceFile } from '../../domain/types'
import { formatCount } from '../dashboard/format'

/** O que foi lido de uma das planilhas: contagens à vista; colunas e prévia, raramente necessárias, recolhidas. */
export function SpreadsheetReading({ source, result }: { source: SourceFile; result: ParsedFile }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">{SOURCE_FILE_LABEL[source]}</h3>
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        <SummaryItem label="Cidades" value={result.citiesDetected.length} />
        <SummaryItem label="Registros válidos" value={result.rowCount} />
        <SummaryItem label="Linhas ignoradas" value={result.skippedRowCount} warn={result.skippedRowCount > 0} />
      </dl>
      <ReadingDetails result={result} />
    </section>
  )
}

function SummaryItem({ label, value, warn = false }: { label: string; value: number; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`text-lg font-semibold ${warn ? 'text-warn' : 'text-ink'}`}>{formatCount(value)}</dd>
    </div>
  )
}

function ReadingDetails({ result }: { result: ParsedFile }) {
  const { columnMapping } = result
  const columns = [
    { label: 'Código', value: columnMapping.categoryCode },
    { label: 'Categoria', value: columnMapping.categoryDescription },
    { label: 'Percentual', value: columnMapping.percentage },
    { label: 'Referência (não usada no cálculo)', value: columnMapping.fidelityMaxPercentage },
  ].filter((column) => column.value)

  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium text-accent">Ver como a planilha foi lida</summary>
      <div className="mt-3 flex flex-col gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">Cidade</dt>
          <dd className="text-ink-2">
            {result.cityStrategy.mode === 'por_aba' ? 'pelo nome da aba' : 'por uma coluna da planilha'}
          </dd>
          {columns.map((column) => (
            <div key={column.label} className="contents">
              <dt className="text-muted">{column.label}</dt>
              <dd className="text-ink-2">coluna "{column.value}"</dd>
            </div>
          ))}
        </dl>
        <PreviewTable headers={result.previewHeaders} rows={result.previewRows} />
      </div>
    </details>
  )
}

function PreviewTable({ headers, rows }: { headers: string[]; rows: Record<string, unknown>[] }) {
  if (rows.length === 0) return null

  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table className="min-w-full divide-y divide-line text-left text-xs">
        <caption className="sr-only">Primeiras linhas da planilha</caption>
        <thead className="bg-subtle">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-3 py-2 font-medium text-ink-2">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, index) => (
            <tr key={index}>
              {headers.map((header) => (
                <td key={header} className="px-3 py-2 text-ink-2">
                  {String(row[header] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

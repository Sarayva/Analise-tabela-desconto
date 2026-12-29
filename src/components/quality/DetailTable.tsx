const MAX_VISIBLE_ROWS = 10

interface DetailTableProps<T> {
  items: T[]
  columns: { header: string; render: (item: T) => string | number }[]
}

/** Tabela compacta de exemplos para um item de qualidade, truncada para não sobrecarregar a tela. */
export function DetailTable<T>({ items, columns }: DetailTableProps<T>) {
  const visible = items.slice(0, MAX_VISIBLE_ROWS)
  const hiddenCount = items.length - visible.length

  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table className="min-w-full divide-y divide-line text-left text-xs">
        <thead className="bg-subtle">
          <tr>
            {columns.map((column) => (
              <th key={column.header} className="px-3 py-1.5 font-medium text-ink-2">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {visible.map((item, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column.header} className="px-3 py-1.5 text-ink-2">
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {hiddenCount > 0 && (
        <p className="border-t border-line px-3 py-1.5 text-xs text-muted">
          e mais {hiddenCount} {hiddenCount === 1 ? 'ocorrência' : 'ocorrências'}.
        </p>
      )}
    </div>
  )
}

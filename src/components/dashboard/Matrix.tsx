import { memo } from 'react'

export interface MatrixAxisItem {
  key: string
  label: string
}

export interface MatrixColumnGroup {
  label: string
  columns: MatrixAxisItem[]
}

export interface MatrixCellView {
  /** Valor escrito na célula, já formatado. */
  text: string
  background: string
  color: string
  /** Contorno na cor dada, para a célula que não pode passar despercebida mesmo com cor de fundo fraca. */
  outline?: string
  /** Frase completa, para o tooltip e para leitores de tela. */
  description: string
}

interface MatrixProps {
  rowHeader: string
  /** Eixo com mais itens — melhor como linha, com scroll vertical. */
  rows: MatrixAxisItem[]
  /** Eixo com menos itens — melhor como coluna. */
  columnGroups: MatrixColumnGroup[]
  getCellView: (row: MatrixAxisItem, column: MatrixAxisItem) => MatrixCellView
  onCellClick: (row: MatrixAxisItem, column: MatrixAxisItem) => void
}

/**
 * Grade Linha × Coluna com o valor escrito em cada célula e a cor reforçando a
 * leitura. São milhares de células: com `memo` e props estáveis, abrir o
 * detalhe de uma delas não redesenha a grade inteira.
 */
export const Matrix = memo(function Matrix({ rowHeader, rows, columnGroups, getCellView, onCellClick }: MatrixProps) {
  const columns = columnGroups.flatMap((group) => group.columns)
  const firstColumnKeys = new Set(columnGroups.slice(1).map((group) => group.columns[0].key))

  // Um respiro entre os grupos separa as cidades de fora das tabelas de Maringá.
  const groupGap = (columnKey: string) => (firstColumnKeys.has(columnKey) ? 'pl-3' : 'pl-px')

  return (
    <div className="max-h-[max(24rem,calc(100vh-12rem))] overflow-auto rounded-md border border-line">
      <table className="w-full border-separate border-spacing-0 text-xs">
        <thead className="sticky top-0 z-20 bg-surface">
          <tr>
            <th
              rowSpan={2}
              scope="col"
              className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-2 text-left align-bottom font-medium text-muted"
            >
              {rowHeader}
            </th>
            {columnGroups.map((group, index) => (
              <th
                key={group.label}
                colSpan={group.columns.length}
                scope="colgroup"
                className={`pt-2 pb-1 text-left font-medium text-muted ${index > 0 ? 'pl-3' : 'pl-px'}`}
              >
                {group.label}
              </th>
            ))}
          </tr>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`min-w-[3.375rem] border-b border-line pr-px pb-2 text-center align-bottom text-[11px] leading-tight font-medium text-ink ${groupGap(column.key)}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="group">
              <th
                scope="row"
                className="sticky left-0 z-10 w-48 max-w-48 min-w-48 bg-surface px-3 text-left text-[11px] leading-tight font-normal text-ink-2 group-hover:bg-subtle group-hover:text-ink"
                title={row.label}
              >
                <span className="line-clamp-2">{row.label}</span>
              </th>
              {columns.map((column) => {
                const { text, background, color, outline, description } = getCellView(row, column)
                return (
                  <td key={column.key} className={`py-px pr-px ${groupGap(column.key)}`}>
                    <button
                      type="button"
                      onClick={() => onCellClick(row, column)}
                      title={description}
                      aria-label={description}
                      className="block h-7 w-full rounded-sm text-center tabular-nums hover:outline-2 hover:outline-ink"
                      style={{
                        backgroundColor: background,
                        color,
                        fontWeight: outline ? 700 : undefined,
                        boxShadow: outline ? `inset 0 0 0 2px ${outline}` : undefined,
                      }}
                    >
                      {text}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
})

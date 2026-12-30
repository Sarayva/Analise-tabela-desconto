import type { ReactNode } from 'react'

interface SortableTableHeaderProps<K extends string> {
  label: string
  columnKey: K
  sortKey: K
  direction: 'asc' | 'desc'
  onSort: (key: K) => void
  /** Colunas numéricas ficam à direita, alinhadas com os valores. */
  align?: 'left' | 'right'
  /** Quebra o título em telas estreitas, para colunas com nomes longos. */
  canWrap?: boolean
  /** Filtro da coluna, ao lado do título. */
  children?: ReactNode
}

export function SortableTableHeader<K extends string>({
  label,
  columnKey,
  sortKey,
  direction,
  onSort,
  align = 'left',
  canWrap = false,
  children,
}: SortableTableHeaderProps<K>) {
  const active = columnKey === sortKey
  return (
    <th
      className="px-3 py-2 text-xs font-medium text-ink-2"
      aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <button
          type="button"
          onClick={() => onSort(columnKey)}
          className={`flex items-center gap-1 hover:text-ink ${canWrap ? 'xl:whitespace-nowrap' : 'whitespace-nowrap'} ${align === 'right' ? 'text-right' : ''}`}
        >
          {label}
          {active && <span aria-hidden="true">{direction === 'asc' ? '▲' : '▼'}</span>}
        </button>
        {children}
      </div>
    </th>
  )
}

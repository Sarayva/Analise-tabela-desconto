export interface GridCell {
  row: number
  column: number
}

/**
 * Célula para onde a tecla leva, como numa planilha: Enter muda de linha, as
 * setas andam uma célula e param nas laterais, e Tab percorre a linha e continua
 * na seguinte. A linha pode sair do intervalo visível, e aí quem chama decide se
 * há outra página. `null` quando a tecla não é de navegação.
 */
export function findNextCell(
  { row, column }: GridCell,
  { key, shiftKey }: { key: string; shiftKey: boolean },
  columnCount: number,
): GridCell | null {
  switch (key) {
    case 'Enter':
      return { row: row + (shiftKey ? -1 : 1), column }
    case 'ArrowDown':
      return { row: row + 1, column }
    case 'ArrowUp':
      return { row: row - 1, column }
    case 'ArrowLeft':
      return { row, column: Math.max(0, column - 1) }
    case 'ArrowRight':
      return { row, column: Math.min(columnCount - 1, column + 1) }
    case 'Tab': {
      const position = row * columnCount + column + (shiftKey ? -1 : 1)
      const nextRow = Math.floor(position / columnCount)
      return { row: nextRow, column: position - nextRow * columnCount }
    }
    default:
      return null
  }
}

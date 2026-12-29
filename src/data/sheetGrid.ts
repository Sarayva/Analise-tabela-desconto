/** Uma aba lida da planilha, sem interpretação. `rows[0]` é sempre a linha 1 do Excel, e a posição 0 de cada linha, a coluna A. */
export interface SheetGrid {
  sheetName: string
  rows: unknown[][]
}

import type { SheetGrid } from './sheetGrid'

/**
 * Lê a planilha inteiramente no navegador: nada é enviado para servidor.
 *
 * O SheetJS é importado dinamicamente porque é uma biblioteca grande que só é
 * necessária depois que há uma planilha, não no carregamento da página.
 */
export async function readPlanilha(content: ArrayBuffer): Promise<SheetGrid[]> {
  const XLSX = await import('xlsx')
  const workbook = XLSX.read(content, { type: 'array' })

  return workbook.SheetNames.map((sheetName) => {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet['!ref']) return { sheetName, rows: [] }
    // Começa sempre em A1, mesmo com linhas ou colunas vazias no início: a
    // exportação usa essas posições para saber que células alterar.
    const { e: end } = XLSX.utils.decode_range(sheet['!ref'])
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      raw: true,
      blankrows: true,
      range: { s: { r: 0, c: 0 }, e: end },
    })
    return { sheetName, rows }
  })
}

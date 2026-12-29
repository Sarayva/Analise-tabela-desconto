export interface CellEdit {
  /** Posição contando do zero: linha 1 do Excel = 0, coluna A = 0. */
  row: number
  column: number
  value: number | string
}

interface ZipEntry {
  content: Uint8Array | number[]
  size: number
}

interface ZipContainer {
  FullPaths: string[]
  FileIndex: ZipEntry[]
}

/**
 * Altera só as células pedidas dentro do .xlsx original e devolve o arquivo
 * novo. Um .xlsx é um zip de XMLs: trocar o valor direto no XML da aba mantém
 * cores, larguras, fórmulas e todo o resto, que se perderiam se o SheetJS
 * regravasse a planilha inteira.
 *
 * No fim, relê o arquivo gerado e confere cada célula: é melhor falhar do que
 * entregar uma planilha com um ajuste a menos.
 */
export async function patchXlsx(content: ArrayBuffer, editsBySheet: Map<string, CellEdit[]>): Promise<ArrayBuffer> {
  const XLSX = await import('xlsx')
  const zip: ZipContainer = XLSX.CFB.read(new Uint8Array(content), { type: 'array' })

  let replacedFormula = false
  for (const [sheetName, edits] of editsBySheet) {
    if (edits.length === 0) continue
    const path = findSheetPath(zip, sheetName)
    const patched = patchSheetXml(readText(zip, path), edits)
    writeText(zip, path, patched.xml)
    replacedFormula ||= patched.replacedFormula
  }
  if (replacedFormula) removeCalcChain(zip)

  const output = new Uint8Array(XLSX.CFB.write(zip, { fileType: 'zip', type: 'array', compression: true }))

  const workbook = XLSX.read(output, { type: 'array' })
  for (const [sheetName, edits] of editsBySheet) {
    for (const { row, column, value } of edits) {
      const cell = workbook.Sheets[sheetName]?.[XLSX.utils.encode_cell({ r: row, c: column })]
      if (cell?.v !== value) {
        throw new Error(`A célula ${columnName(column)}${row + 1} da aba ${sheetName} não foi gravada.`)
      }
    }
  }

  return output.buffer
}

/** Troca ou cria células no XML de uma aba. Exportada para teste. */
export function patchSheetXml(xml: string, edits: CellEdit[]): { xml: string; replacedFormula: boolean } {
  const editsByRow = new Map<number, CellEdit[]>()
  for (const edit of edits) {
    const rowEdits = editsByRow.get(edit.row + 1)
    if (rowEdits) rowEdits.push(edit)
    else editsByRow.set(edit.row + 1, [edit])
  }

  let replacedFormula = false
  const missingRows = new Set(editsByRow.keys())
  let patched = xml.replace(
    /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g,
    (original: string, attributes: string, cells: string | undefined) => {
      const rowNumber = Number(readAttribute(attributes, 'r'))
      const rowEdits = editsByRow.get(rowNumber)
      if (!rowEdits) return original
      missingRows.delete(rowNumber)
      const result = patchRowCells(cells ?? '', rowEdits)
      replacedFormula ||= result.replacedFormula
      // `spans` é só uma dica de quais colunas a linha ocupa, e deixaria de valer com uma célula nova.
      return `<row${attributes.replace(/\s+spans="[^"]*"/, '')}>${result.cells}</row>`
    },
  )

  for (const rowNumber of Array.from(missingRows).sort((a, b) => a - b)) {
    const { cells } = patchRowCells('', editsByRow.get(rowNumber) ?? [])
    patched = insertRow(patched, rowNumber, `<row r="${rowNumber}">${cells}</row>`)
  }

  return { xml: extendDimension(patched, Math.max(...editsByRow.keys())), replacedFormula }
}

function patchRowCells(cells: string, edits: CellEdit[]): { cells: string; replacedFormula: boolean } {
  let replacedFormula = false
  // Os espaços entre as células não têm significado no formato e são descartados.
  const parsed = Array.from(cells.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g), ([xml, attributes, content]) => ({
    xml,
    column: columnIndex(readAttribute(attributes, 'r') ?? ''),
    style: readAttribute(attributes, 's'),
    content: content ?? '',
  }))

  for (const edit of edits) {
    const position = parsed.findIndex(({ column }) => column >= edit.column)
    const existing = position !== -1 && parsed[position].column === edit.column ? parsed[position] : null
    if (existing?.content.includes('<f')) {
      if (/<f[^>]*\st="(shared|array)"/.test(existing.content)) {
        throw new Error(`A célula ${columnName(edit.column)}${edit.row + 1} usa uma fórmula compartilhada.`)
      }
      replacedFormula = true
    }

    const cell = { xml: buildCell(edit, existing?.style ?? null), column: edit.column, style: null, content: '' }
    if (existing) parsed[position] = cell
    else parsed.splice(position === -1 ? parsed.length : position, 0, cell)
  }

  return { cells: parsed.map(({ xml }) => xml).join(''), replacedFormula }
}

function buildCell({ row, column, value }: CellEdit, style: string | null): string {
  const attributes = `r="${columnName(column)}${row + 1}"${style === null ? '' : ` s="${style}"`}`
  return typeof value === 'number'
    ? `<c ${attributes}><v>${value}</v></c>`
    : `<c ${attributes} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`
}

function insertRow(xml: string, rowNumber: number, rowXml: string): string {
  const nextRow = Array.from(xml.matchAll(/<row\b([^>]*)>/g)).find(
    ([, attributes]) => Number(readAttribute(attributes, 'r')) > rowNumber,
  )
  const position = nextRow?.index ?? xml.indexOf('</sheetData>')
  return xml.slice(0, position) + rowXml + xml.slice(position)
}

/** O XML declara a área usada da aba; uma linha nova no fim precisa caber nela. */
function extendDimension(xml: string, lastRow: number): string {
  return xml.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)(\d+)"/, (_, start: string, row: string) => {
    return `${start}${Math.max(Number(row), lastRow)}"`
  })
}

function findSheetPath(zip: ZipContainer, sheetName: string): string {
  const sheets = readText(zip, 'xl/workbook.xml').match(/<sheet\b[^>]*>/g) ?? []
  const sheet = sheets.find((tag) => unescapeXml(readAttribute(tag, 'name') ?? '') === sheetName)
  const relationshipId = sheet?.match(/\s\w+:id="([^"]*)"/)?.[1]
  const relationships = readText(zip, 'xl/_rels/workbook.xml.rels').match(/<Relationship\b[^>]*>/g) ?? []
  const relationship = relationships.find((tag) => readAttribute(tag, 'Id') === relationshipId)
  const target = relationship && readAttribute(relationship, 'Target')
  if (!relationshipId || !target) throw new Error(`Não foi possível localizar a aba ${sheetName} dentro do arquivo.`)
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`
}

/** A lista de ordem de cálculo ainda citaria a célula que deixou de ter fórmula, e o Excel acusaria arquivo danificado. Ele a recria sozinho. */
function removeCalcChain(zip: ZipContainer): void {
  const path = 'xl/calcChain.xml'
  if (!findEntry(zip, path)) return
  writeText(zip, path, '')
  writeText(
    zip,
    '[Content_Types].xml',
    readText(zip, '[Content_Types].xml').replace(/<Override\b[^>]*calcChain\.xml[^>]*\/>/, ''),
  )
  const relationshipsPath = 'xl/_rels/workbook.xml.rels'
  writeText(
    zip,
    relationshipsPath,
    readText(zip, relationshipsPath).replace(/<Relationship\b[^>]*calcChain\.xml[^>]*\/>/, ''),
  )
}

function findEntry(zip: ZipContainer, path: string): ZipEntry | undefined {
  return zip.FileIndex[zip.FullPaths.indexOf(zip.FullPaths[0] + path)]
}

function readText(zip: ZipContainer, path: string): string {
  const entry = findEntry(zip, path)
  if (!entry) throw new Error(`O arquivo não tem ${path}.`)
  return new TextDecoder().decode(Uint8Array.from(entry.content))
}

function writeText(zip: ZipContainer, path: string, text: string): void {
  const entry = findEntry(zip, path)
  if (!entry) throw new Error(`O arquivo não tem ${path}.`)
  entry.content = new TextEncoder().encode(text)
  // Um item de tamanho zero fica fora do zip gerado.
  entry.size = entry.content.length
}

function readAttribute(tag: string, name: string): string | null {
  return tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1] ?? null
}

function columnIndex(cellReference: string): number {
  const letters = cellReference.replace(/\d+$/, '')
  return Array.from(letters).reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

function columnName(column: number): string {
  const letter = String.fromCharCode(65 + (column % 26))
  return column < 26 ? letter : columnName(Math.floor(column / 26) - 1) + letter
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function unescapeXml(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

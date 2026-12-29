import { normalizeHeader } from './normalizeHeader'

/** Posição da primeira coluna, entre `from` e `to`, cujo cabeçalho é um dos nomes aceitos. */
export function findHeaderColumn(
  headerRow: unknown[],
  acceptedHeaders: string[],
  from = 0,
  to = headerRow.length,
): number | null {
  for (let column = from; column < to; column += 1) {
    const header = headerRow[column]
    if (typeof header === 'string' && acceptedHeaders.includes(normalizeHeader(header))) return column
  }
  return null
}

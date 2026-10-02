/** Data local (AAAA-MM-DD) para nome de arquivo — toISOString() usaria UTC e viraria o dia após as 21h no Brasil. */
export function fileDateStamp(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

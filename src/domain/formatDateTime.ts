/** Data e hora locais no formato brasileiro, ex.: "02/10/2026 14:30". */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)
  return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

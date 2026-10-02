export function formatPercentage(value: number | null, digits = 1): string {
  return value === null ? '—' : `${value.toFixed(digits)}%`
}

export function formatPoints(value: number | null, digits = 1): string {
  return value === null ? '—' : `${value.toFixed(digits)} p.p.`
}

export function formatCount(value: number): string {
  return value.toLocaleString('pt-BR')
}

/** Data e hora locais no formato brasileiro, ex.: "02/10/2026 14:30". */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)
  return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

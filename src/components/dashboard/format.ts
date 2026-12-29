// Criar um Intl.NumberFormat é caro, e a matriz formata milhares de células de uma vez.
const formatterByDigits = new Map<string, Intl.NumberFormat>()

function getFormatter(minimumFractionDigits: number, maximumFractionDigits: number): Intl.NumberFormat {
  const key = `${minimumFractionDigits}-${maximumFractionDigits}`
  let formatter = formatterByDigits.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits, maximumFractionDigits })
    formatterByDigits.set(key, formatter)
  }
  return formatter
}

/** Número com casas decimais fixas no padrão brasileiro, ex.: "5,2". */
export function formatDecimal(value: number, digits = 1): string {
  return getFormatter(digits, digits).format(value)
}

/** Número com no máximo uma casa decimal, ex.: "5,2" ou "20" — para espaços apertados. */
export function formatCompactDecimal(value: number): string {
  return getFormatter(0, 1).format(value)
}

export function formatPercentage(value: number | null, digits = 1): string {
  return value === null ? '—' : `${formatDecimal(value, digits)}%`
}

export function formatPoints(value: number | null, digits = 1): string {
  return value === null ? '—' : `${formatDecimal(value, digits)} p.p.`
}

export function formatCount(value: number): string {
  return value.toLocaleString('pt-BR')
}

/** Data e hora locais no formato brasileiro, ex.: "02/10/2026 14:30". */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)
  return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** Data local no formato brasileiro, ex.: "02/10/2026". */
export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('pt-BR')
}

/** De quando são as planilhas em análise. Separa as duas datas quando foram enviadas em dias diferentes. */
export function describeUploadDates(fidelityUploadedAt: string, limitUploadedAt: string): string {
  const fidelityDate = formatDate(fidelityUploadedAt)
  const limitDate = formatDate(limitUploadedAt)
  return fidelityDate === limitDate
    ? `Planilhas enviadas em ${fidelityDate}`
    : `Fidelidade enviada em ${fidelityDate}, Limite em ${limitDate}`
}

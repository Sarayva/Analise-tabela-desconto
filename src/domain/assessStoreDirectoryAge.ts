const MS_PER_DAY = 24 * 60 * 60 * 1000

export interface StoreDirectoryAge {
  daysSinceUpload: number
  isStale: boolean
}

/**
 * Idade da base de lojas em dias de calendário (não em blocos de 24h): um
 * upload feito ontem à noite conta como "há 1 dia" já de manhã. Retorna null
 * quando não há data registrada — bases salvas antes de o upload passar a
 * ser datado não têm como ter a idade calculada.
 */
export function assessStoreDirectoryAge(
  uploadedAt: string | null,
  now: Date,
  staleAfterDays: number,
): StoreDirectoryAge | null {
  if (uploadedAt === null) return null

  const uploadDate = new Date(uploadedAt)
  if (Number.isNaN(uploadDate.getTime())) return null

  // Relógio do computador atrasado em relação ao upload não deve virar idade negativa.
  const daysSinceUpload = Math.max(0, Math.round((startOfDay(now) - startOfDay(uploadDate)) / MS_PER_DAY))

  return { daysSinceUpload, isStale: daysSinceUpload >= staleAfterDays }
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

import { classifyGapSituation } from './classifyGapSituation'
import { adjustmentKey, resolveAdjustedValues } from './resolveAdjustedValues'
import type { Adjustment, DiscountRecord } from './types'

/**
 * Efeito dos ajustes sobre a inconsistência de um registro:
 * - `pendente`: já era inconsistente na planilha e continua sendo;
 * - `corrigida`: era inconsistente e o ajuste resolveu;
 * - `criada_pelo_ajuste`: estava certo na planilha e o ajuste o tornou inconsistente;
 * - `sem_inconsistencia`: nem antes, nem depois.
 */
export type CorrectionStatus = 'pendente' | 'corrigida' | 'criada_pelo_ajuste' | 'sem_inconsistencia'

export function resolveCorrectionStatus(
  record: DiscountRecord,
  adjustment: Adjustment | undefined,
): CorrectionStatus {
  const { gap } = resolveAdjustedValues(record, adjustment)
  const wasInconsistent = record.situation === 'inconsistencia'
  const isInconsistent = gap !== null && classifyGapSituation(gap) === 'inconsistencia'

  if (wasInconsistent) return isInconsistent ? 'pendente' : 'corrigida'
  return isInconsistent ? 'criada_pelo_ajuste' : 'sem_inconsistencia'
}

export function needsCorrection(status: CorrectionStatus): boolean {
  return status === 'pendente' || status === 'criada_pelo_ajuste'
}

export interface CorrectionProgress {
  /** Inconsistências que vieram nas planilhas. */
  total: number
  corrected: number
  /** Inconsistências que não existiam nas planilhas e surgiram por causa de um ajuste. */
  createdByAdjustment: number
  /** O que ainda precisa de correção: as pendentes mais as criadas por ajuste. */
  remaining: number
}

export function summarizeCorrectionProgress(
  records: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
): CorrectionProgress {
  const progress = emptyProgress()
  for (const record of records) addToProgress(progress, record, adjustments)
  return progress
}

/** O mesmo resumo, separado por tabela (`DiscountRecord.city`), inclusive as que não têm nada a corrigir. */
export function summarizeCorrectionProgressByCity(
  records: DiscountRecord[],
  adjustments: Record<string, Adjustment>,
): Map<string, CorrectionProgress> {
  const progressByCity = new Map<string, CorrectionProgress>()
  for (const record of records) {
    const progress = progressByCity.get(record.city) ?? emptyProgress()
    addToProgress(progress, record, adjustments)
    progressByCity.set(record.city, progress)
  }
  return progressByCity
}

function emptyProgress(): CorrectionProgress {
  return { total: 0, corrected: 0, createdByAdjustment: 0, remaining: 0 }
}

function addToProgress(
  progress: CorrectionProgress,
  record: DiscountRecord,
  adjustments: Record<string, Adjustment>,
): void {
  const status = resolveCorrectionStatus(record, adjustments[adjustmentKey(record.city, record.categoryCode)])
  if (status === 'pendente' || status === 'corrigida') progress.total += 1
  if (status === 'corrigida') progress.corrected += 1
  if (status === 'criada_pelo_ajuste') progress.createdByAdjustment += 1
  if (needsCorrection(status)) progress.remaining += 1
}

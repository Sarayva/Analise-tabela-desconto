import { useMemo } from 'react'
import { analyzeMissingCategories } from '../../domain/analyzeMissingCategories'
import { type CorrectionProgress, summarizeCorrectionProgress } from '../../domain/correctionProgress'
import type { DiscountRecord } from '../../domain/types'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount } from './format'

interface CorrectionOverviewProps {
  /** Todos os registros, sem filtro: o que falta em uma tabela só se vê comparando com as outras. */
  allRecords: DiscountRecord[]
  /** Registros da cidade e da categoria filtradas, em qualquer situação: o universo do contador. */
  recordsInScope: DiscountRecord[]
}

/** Quanto das inconsistências já foi corrigido e se ainda falta alguma categoria. */
export function CorrectionOverview({ allRecords, recordsInScope }: CorrectionOverviewProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const progress = useMemo(
    () => summarizeCorrectionProgress(recordsInScope, adjustments),
    [recordsInScope, adjustments],
  )

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <ProgressSummary progress={progress} />
      <MissingCategoriesNotice allRecords={allRecords} />
    </div>
  )
}

function ProgressSummary({ progress }: { progress: CorrectionProgress }) {
  const { total, corrected, createdByAdjustment } = progress

  return (
    <div>
      {total === 0 ? (
        <p className="text-base font-semibold text-ink">Nenhuma inconsistência na planilha para este filtro</p>
      ) : (
        <>
          <p className="text-base text-ink-2">
            <span className="mr-1 text-4xl font-bold tracking-tight text-ink">{formatCount(corrected)}</span> de {formatCount(total)}{' '}
            {total === 1 ? 'inconsistência corrigida' : 'inconsistências corrigidas'}
          </p>
          <div
            role="progressbar"
            aria-label="Inconsistências corrigidas"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={corrected}
            className="mt-2 h-2 max-w-md overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-status-good" style={{ width: `${(corrected / total) * 100}%` }} />
          </div>
        </>
      )}
      {createdByAdjustment > 0 && (
        <p className="mt-2 text-sm font-medium text-danger">
          {createdByAdjustment === 1
            ? '1 inconsistência nova criada por um ajuste'
            : `${formatCount(createdByAdjustment)} inconsistências novas criadas por ajustes`}
        </p>
      )}
    </div>
  )
}

/** Olha todas as tabelas, mesmo com filtro: só dá para saber o que falta comparando com as outras. */
function MissingCategoriesNotice({ allRecords }: { allRecords: DiscountRecord[] }) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const count = useMemo(
    () => analyzeMissingCategories(allRecords, adjustments).incompleteCategories.length,
    [allRecords, adjustments],
  )
  if (count === 0) return null

  return (
    <p className="mt-4 text-sm text-warn">
      <span aria-hidden="true">⚠ </span>
      {count === 1
        ? '1 categoria não está em todas as tabelas.'
        : `${formatCount(count)} categorias não estão em todas as tabelas.`}{' '}
      <button type="button" onClick={() => setActiveSection('categorias-ausentes')} className="link">
        Ver onde faltam
      </button>
    </p>
  )
}

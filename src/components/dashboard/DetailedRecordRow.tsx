import { memo } from 'react'
import { classifyGapSituation } from '../../domain/classifyGapSituation'
import { needsCorrection, resolveCorrectionStatus } from '../../domain/correctionProgress'
import { adjustmentKey, invertAdjustedValues, resolveAdjustedValues } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord, GapSituation } from '../../domain/types'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { classifyPercentageOutlier } from '../../validation/detectPercentageOutliers'
import { formatPercentage, formatPoints } from './format'

const SITUATION_LABEL: Record<GapSituation, string> = {
  inconsistencia: 'Inconsistência',
  sem_espaco_adicional: 'Sem espaço adicional',
  regular: 'Regular',
}

interface DetailedRecordRowProps {
  record: DiscountRecord
  adjustment: Adjustment | undefined
}

/** Um registro com o valor da planilha e, ao lado, o campo para corrigi-lo. Memorizada: digitar num campo só refaz a própria linha. */
export const DetailedRecordRow = memo(function DetailedRecordRow({ record, adjustment }: DetailedRecordRowProps) {
  const setFidelityAdjustment = useAdjustmentsStore((state) => state.setFidelityAdjustment)
  const setLimitAdjustment = useAdjustmentsStore((state) => state.setLimitAdjustment)
  const saveAdjustments = useAdjustmentsStore((state) => state.saveAdjustments)
  const clearAdjustment = useAdjustmentsStore((state) => state.clearAdjustment)

  const adjusted = resolveAdjustedValues(record, adjustment)
  const status = resolveCorrectionStatus(record, adjustment)
  const hasAdjustment = adjustment !== undefined && (adjustment.fidelity !== null || adjustment.limit !== null)
  const tabelaLabel = tabelaDisplayLabel(record.city)
  const rowName = `${record.categoryDescription}, ${tabelaLabel}`

  // Só uma faixa na lateral: com a linha inteira pintada, uma lista de inconsistências vira um bloco vermelho.
  const stripeClass = needsCorrection(status)
    ? 'border-l-status-critical'
    : status === 'corrigida'
      ? 'border-l-status-good'
      : 'border-l-transparent'

  return (
    <tr className="hover:bg-subtle">
      <td className={`border-l-4 py-1.5 pr-1.5 pl-2 text-ink-2 min-[1400px]:pr-3 min-[1400px]:whitespace-nowrap ${stripeClass}`}>
        {tabelaLabel}
      </td>
      <td className="whitespace-nowrap px-1.5 py-1.5 min-[1400px]:px-3 text-right tabular-nums text-ink-2">{record.categoryCode}</td>
      <td className="px-1.5 py-1.5 wrap-anywhere min-[1400px]:px-3 text-ink-2">{record.categoryDescription}</td>
      <AdjustableCell
        original={record.fidelityPercentage}
        adjustedValue={adjustment?.fidelity ?? null}
        inputLabel={`Nova Fidelidade de ${rowName}`}
        onChange={(value) => setFidelityAdjustment(record.city, record.categoryCode, value)}
      />
      <AdjustableCell
        original={record.limitPercentage}
        adjustedValue={adjustment?.limit ?? null}
        inputLabel={`Novo Limite de ${rowName}`}
        onChange={(value) => setLimitAdjustment(record.city, record.categoryCode, value)}
      />
      <td className="whitespace-nowrap px-1.5 py-1.5 min-[1400px]:px-3 text-right tabular-nums">
        {adjusted.gap !== record.gap && (
          <span className="block text-xs text-ink-2 min-[1400px]:mr-1.5 min-[1400px]:inline min-[1400px]:text-sm">{formatPoints(record.gap)} →</span>
        )}
        <span className={needsCorrection(status) ? 'font-semibold text-danger' : 'font-medium text-ink'}>
          {formatPoints(adjusted.gap)}
        </span>
      </td>
      <td className="px-1.5 py-1.5 min-[1400px]:px-3 min-[1400px]:whitespace-nowrap">
        <div className="flex flex-col items-start justify-between gap-y-1 min-[1700px]:flex-row min-[1700px]:items-center min-[1700px]:gap-3">
          <SituationLabel status={status} adjustedGap={adjusted.gap} hasAdjustment={hasAdjustment} />
          {/* Fora do Tab, que percorre só os campos. Pelo teclado, apagar os valores desfaz e digitá-los trocados inverte. */}
          <div className="flex items-center gap-2">
            {needsCorrection(status) && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() =>
                  saveAdjustments({
                    [adjustmentKey(record.city, record.categoryCode)]: invertAdjustedValues(record, adjustment),
                  })
                }
                aria-label={`Inverter Fidelidade e Limite de ${rowName}`}
                title={`Trocar: Fidelidade ${formatPercentage(adjusted.limit)} e Limite ${formatPercentage(adjusted.fidelity)}`}
                className="rounded-md border border-line-strong bg-surface px-2 py-0.5 text-xs font-medium text-ink-2 hover:bg-subtle"
              >
                Inverter
              </button>
            )}
            {hasAdjustment && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => clearAdjustment(record.city, record.categoryCode)}
                aria-label={`Desfazer ajuste de ${rowName}`}
                className="text-xs font-medium link"
              >
                Desfazer
              </button>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
})

interface AdjustableCellProps {
  original: number | null
  adjustedValue: number | null
  inputLabel: string
  onChange: (value: number | null) => void
}

function AdjustableCell({ original, adjustedValue, inputLabel, onChange }: AdjustableCellProps) {
  const isOutOfRange = adjustedValue !== null && classifyPercentageOutlier(adjustedValue) !== null

  return (
    <td className="px-1.5 py-1.5 min-[1400px]:px-3">
      <div className="flex items-center justify-end gap-2">
        <span
          className={`whitespace-nowrap tabular-nums ${adjustedValue === null ? 'text-ink' : 'text-ink-2 line-through'}`}
        >
          {formatPercentage(original)}
        </span>
        <input
          type="number"
          step="0.1"
          value={adjustedValue ?? ''}
          placeholder="Novo"
          aria-label={inputLabel}
          aria-invalid={isOutOfRange}
          onFocus={(event) => event.currentTarget.select()}
          // Com o campo ativo, a rodinha mudaria o valor em vez de rolar a página.
          onWheel={(event) => event.currentTarget.blur()}
          onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
          className={`w-16 rounded-md min-[1400px]:w-20 border bg-surface px-1 py-1 text-right min-[1400px]:px-2 text-sm text-ink ${
            isOutOfRange ? 'border-danger' : 'border-line-strong'
          }`}
        />
      </div>
      {isOutOfRange && <p className="mt-0.5 text-right text-xs text-danger">Fora de 0% a 100%</p>}
    </td>
  )
}

interface SituationLabelProps {
  status: ReturnType<typeof resolveCorrectionStatus>
  adjustedGap: number | null
  hasAdjustment: boolean
}

function SituationLabel({ status, adjustedGap, hasAdjustment }: SituationLabelProps) {
  if (status === 'corrigida') return <span className="font-medium text-ok">✓ Corrigida</span>
  if (status === 'criada_pelo_ajuste') return <span className="font-medium text-danger">Criada pelo ajuste</span>
  if (status === 'pendente') {
    return (
      <span className="font-medium text-danger">{hasAdjustment ? 'Ainda inconsistente' : 'Inconsistência'}</span>
    )
  }
  return (
    <span className="text-ink-2">
      {adjustedGap === null ? 'Sem par' : SITUATION_LABEL[classifyGapSituation(adjustedGap)]}
    </span>
  )
}

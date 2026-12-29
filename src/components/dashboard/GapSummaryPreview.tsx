import type { GapSituation } from '../../domain/types'
import type { GapDistributionSummary } from '../../domain/summarizeGapDistribution'
import { formatCount, formatPercentage, formatPoints } from './format'

const SITUATIONS: { id: GapSituation; label: string; description: string; fill: string; textOnFill: string }[] = [
  {
    id: 'inconsistencia',
    label: 'Inconsistência',
    description: 'Limite menor que a Fidelidade',
    fill: 'bg-status-critical',
    textOnFill: 'text-white',
  },
  {
    id: 'sem_espaco_adicional',
    label: 'Sem espaço adicional',
    description: 'Limite igual à Fidelidade',
    fill: 'bg-status-warning',
    textOnFill: 'text-black',
  },
  {
    id: 'regular',
    label: 'Regular',
    description: 'Ainda há espaço para negociar',
    fill: 'bg-status-good',
    textOnFill: 'text-black',
  },
]

/** Abaixo disto a parcela não cabe escrita dentro do segmento; ela continua na legenda. */
const MIN_PERCENTAGE_FOR_INLINE_LABEL = 14

interface GapSummaryPreviewProps {
  summary: GapDistributionSummary
}

/** Como as combinações se dividem entre as três situações, e as estatísticas do GAP. */
export function GapSummaryPreview({ summary }: GapSummaryPreviewProps) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Situação dos descontos</h3>
      <p className="mt-1 text-sm text-muted">
        {formatCount(summary.totalWithGap)} combinações presentes nos dois arquivos
      </p>

      <div className="mt-4 flex h-7 gap-0.5" aria-hidden="true">
        {SITUATIONS.map(({ id, label, fill, textOnFill }) => {
          const { count, percentage } = summary.bySituation[id]
          if (count === 0) return null
          return (
            <div
              key={id}
              className={`flex items-center rounded px-2 text-xs font-medium ${fill} ${textOnFill}`}
              style={{ flex: `${percentage} 0 0`, minWidth: 4, paddingInline: percentage < MIN_PERCENTAGE_FOR_INLINE_LABEL ? 0 : undefined }}
              title={`${label}: ${formatCount(count)} (${formatPercentage(percentage)})`}
            >
              {percentage >= MIN_PERCENTAGE_FOR_INLINE_LABEL && formatPercentage(percentage, 0)}
            </div>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-col gap-3">
        {SITUATIONS.map(({ id, label, description, fill }) => (
          <li key={id} className="flex items-start gap-2 text-sm">
            <span className={`mt-1 size-3 shrink-0 rounded-sm ${fill}`} aria-hidden="true" />
            <span className="flex-1">
              <span className="block font-medium text-ink">{label}</span>
              <span className="block text-xs text-muted">{description}</span>
            </span>
            <span className="text-right tabular-nums">
              <span className="block font-semibold text-ink">{formatCount(summary.bySituation[id].count)}</span>
              <span className="block text-xs text-muted">{formatPercentage(summary.bySituation[id].percentage)}</span>
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
        <Stat label="Menor GAP" value={summary.minGap} />
        <Stat label="Mediana" value={summary.medianGap} />
        <Stat label="Maior GAP" value={summary.maxGap} />
      </dl>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink">{formatPoints(value)}</dd>
    </div>
  )
}

interface TrendIndicatorProps {
  before: number | null
  after: number | null
}

/** Seta indicando se um valor ajustado subiu ou desceu em relação ao original — só a direção, sem julgar se é bom ou ruim (depende do campo). */
export function TrendIndicator({ before, after }: TrendIndicatorProps) {
  if (before === null || after === null || before === after) return null

  const increased = after > before

  return (
    <span
      className={`text-xs font-bold ${increased ? 'text-emerald-600' : 'text-red-600'}`}
      title={`${increased ? 'Subiu' : 'Caiu'} de ${before} para ${after}`}
      aria-label={increased ? 'Subiu' : 'Caiu'}
    >
      {increased ? '▲' : '▼'}
    </span>
  )
}

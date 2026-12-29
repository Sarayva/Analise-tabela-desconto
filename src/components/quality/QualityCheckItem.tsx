import type { ReactNode } from 'react'
import { formatCount } from '../dashboard/format'

interface QualityCheckItemProps {
  count: number
  /** Frase que segue a contagem, ex.: ["linha ignorada", "linhas ignoradas"]. */
  problemLabel: [singular: string, plural: string]
  description?: string
  children?: ReactNode
}

/** Um problema de qualidade encontrado: contagem, explicação e, se houver, os exemplos. */
export function QualityCheckItem({ count, problemLabel, description, children }: QualityCheckItemProps) {
  return (
    <li className="flex items-start gap-2 py-3">
      <span className="text-warn" aria-hidden="true">
        ⚠
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink">
          <span className="font-semibold">{formatCount(count)}</span> {problemLabel[count === 1 ? 0 : 1]}
        </p>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        {children && (
          <details className="mt-1.5">
            <summary className="cursor-pointer text-sm text-accent">Ver detalhes</summary>
            <div className="mt-2">{children}</div>
          </details>
        )}
      </div>
    </li>
  )
}

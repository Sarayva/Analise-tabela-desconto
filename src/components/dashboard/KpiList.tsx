import { formatCount, formatPercentage, formatPoints } from './format'

interface KpiListProps {
  averageFidelity: number | null
  averageLimit: number | null
  averageGap: number | null
  unmatchedCount: number
}

/** Médias do filtro atual, para o painel escuro de destaque do Resumo. */
export function KpiList({ averageFidelity, averageLimit, averageGap, unmatchedCount }: KpiListProps) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-5 lg:grid-cols-4">
      <Kpi label="Fidelidade média" value={formatPercentage(averageFidelity)} description="Desconto praticado" />
      <Kpi label="Limite médio" value={formatPercentage(averageLimit)} description="Desconto máximo permitido" />
      <Kpi label="GAP médio" value={formatPoints(averageGap)} description="Limite menos Fidelidade" />
      <Kpi label="Sem correspondência" value={formatCount(unmatchedCount)} description="Só Fidelidade ou só Limite" />
    </dl>
  )
}

function Kpi({ label, value, description }: { label: string; value: string; description: string }) {
  return (
    <div>
      <dt className="text-sm text-on-dark-2">{label}</dt>
      <dd>
        <span className="mt-0.5 block text-2xl font-semibold tracking-tight text-on-dark">{value}</span>
        <span className="block text-xs text-on-dark-2">{description}</span>
      </dd>
    </div>
  )
}

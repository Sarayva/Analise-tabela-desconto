import { useAnalysisData } from '../../state/useAnalysisData'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'
import { QualitySummary } from './QualitySummary'
import { TabelasReading } from './TabelasReading'

/** Conferência da planilha enviada: qualidade dos dados e como as três abas foram ligadas. */
export function DataCheckSection() {
  const data = usePlanilhaStore((state) => state.planilha?.data)
  const { qualityReport } = useAnalysisData()
  if (!data || !qualityReport) return null

  return (
    <div className="flex flex-col gap-6">
      <QualitySummary report={qualityReport} />
      <TabelasReading data={data} />
    </div>
  )
}

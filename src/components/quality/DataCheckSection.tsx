import { useMemo } from 'react'
import { useAnalysisData } from '../../state/useAnalysisData'
import { useStoreAssignmentProblems } from '../../state/useStoreAssignmentProblems'
import { useStoreDirectoryStore } from '../../state/useStoreDirectoryStore'
import { useUploadStore } from '../../state/useUploadStore'
import { QualitySummary } from './QualitySummary'
import { SpreadsheetReading } from './SpreadsheetReading'
import { StoreAssignmentAlert } from './StoreAssignmentAlert'

/** Conferência das planilhas enviadas: lojas em tabela errada, qualidade dos dados e como cada arquivo foi lido. */
export function DataCheckSection() {
  const fidelity = useUploadStore((state) => state.fidelidade.result)
  const limit = useUploadStore((state) => state.limite.result)
  const hasStoreDirectory = useStoreDirectoryStore((state) => state.entries.length > 0)
  const { qualityReport } = useAnalysisData()
  const storeProblems = useStoreAssignmentProblems()

  const availableTabelas = useMemo(
    () =>
      Array.from(new Set([...(fidelity?.citiesDetected ?? []), ...(limit?.citiesDetected ?? [])])).sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      ),
    [fidelity, limit],
  )

  return (
    <div className="flex flex-col gap-6">
      {hasStoreDirectory ? (
        <StoreAssignmentAlert problems={storeProblems} availableTabelas={availableTabelas} />
      ) : (
        <p className="text-sm text-ink-2">
          Sem a lista de lojas, o painel não confere se alguma loja está na tabela de desconto errada.
        </p>
      )}

      {qualityReport && <QualitySummary report={qualityReport} />}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {fidelity && <SpreadsheetReading source="fidelidade" result={fidelity} />}
        {limit && <SpreadsheetReading source="limite" result={limit} />}
      </div>
    </div>
  )
}

import { useMemo } from 'react'
import { SOURCE_FILE_LABEL } from '../../config/fileFormat'
import { applyStoreOverrides } from '../../domain/applyStoreOverrides'
import { useAnalysisData } from '../../state/useAnalysisData'
import { useStoreDirectoryStore } from '../../state/useStoreDirectoryStore'
import { useStoreOverridesStore } from '../../state/useStoreOverridesStore'
import { useUploadStore } from '../../state/useUploadStore'
import { findStoreAssignmentProblems } from '../../validation/findStoreAssignmentProblems'
import { QualitySummary } from '../quality/QualitySummary'
import { StoreAssignmentAlert } from '../quality/StoreAssignmentAlert'
import { FileDropZone } from './FileDropZone'
import { FilePreviewCard } from './FilePreviewCard'

export function UploadScreen() {
  const fidelidade = useUploadStore((state) => state.fidelidade)
  const limite = useUploadStore((state) => state.limite)
  const loadFile = useUploadStore((state) => state.loadFile)

  const storeDirectory = useStoreDirectoryStore()
  const overrides = useStoreOverridesStore((state) => state.overrides)

  const { qualityReport, storeAssignments } = useAnalysisData()

  const storeAssignmentProblems = useMemo(() => {
    if (storeAssignments.length === 0) return []
    const withOverrides = applyStoreOverrides(storeAssignments, overrides)
    return findStoreAssignmentProblems(withOverrides, storeDirectory.entries)
  }, [storeAssignments, overrides, storeDirectory.entries])

  const availableTabelas = useMemo(
    () =>
      Array.from(new Set([...(fidelidade.result?.citiesDetected ?? []), ...(limite.result?.citiesDetected ?? [])])).sort(
        (a, b) => a.localeCompare(b, 'pt-BR'),
      ),
    [fidelidade.result, limite.result],
  )

  return (
    <div className="flex w-full flex-col gap-6 text-left">
      <div className="grid gap-6 sm:grid-cols-2">
        <FileDropZone
          label={SOURCE_FILE_LABEL.fidelidade}
          description="Desconto praticado/inicial. Pode selecionar mais de um arquivo (ex.: lojas de fora + Maringá)."
          status={fidelidade.status}
          fileNames={fidelidade.fileNames}
          multiple
          onFilesSelected={(files) => loadFile('fidelidade', files)}
        />
        <FileDropZone
          label={SOURCE_FILE_LABEL.limite}
          description="Desconto máximo permitido. Pode selecionar mais de um arquivo (ex.: lojas de fora + Maringá)."
          status={limite.status}
          fileNames={limite.fileNames}
          multiple
          onFilesSelected={(files) => loadFile('limite', files)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FilePreviewCard title={SOURCE_FILE_LABEL.fidelidade} slot={fidelidade} />
        <FilePreviewCard title={SOURCE_FILE_LABEL.limite} slot={limite} />
      </div>

      {storeDirectory.entries.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-600">
          Nenhuma lista de lojas configurada — configure em{' '}
          <span className="font-medium">Configurações</span> para validar se alguma loja está na
          tabela de desconto errada.
        </p>
      ) : (
        <StoreAssignmentAlert problems={storeAssignmentProblems} availableTabelas={availableTabelas} />
      )}

      {qualityReport && <QualitySummary report={qualityReport} />}
    </div>
  )
}

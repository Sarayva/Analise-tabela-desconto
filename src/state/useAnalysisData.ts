import { useMemo } from 'react'
import { applyStoreOverrides } from '../domain/applyStoreOverrides'
import { buildDiscountRecords } from '../domain/buildDiscountRecords'
import { resolveStoreTabelas, type StoreTabela } from '../domain/resolveStoreTabelas'
import type { DiscountRecord, StoreAssignment } from '../domain/types'
import { buildDataQualityReport, type DataQualityReport } from '../validation/buildDataQualityReport'
import { useStoreDirectoryStore } from './useStoreDirectoryStore'
import { useStoreOverridesStore } from './useStoreOverridesStore'
import { useUploadStore } from './useUploadStore'

export interface AnalysisData {
  bothReady: boolean
  qualityReport: DataQualityReport | null
  records: DiscountRecord[] | null
  /** Atribuições loja→tabela extraídas dos dois arquivos (Fidelidade + Limite), sem correções aplicadas. */
  storeAssignments: StoreAssignment[]
  /** Cada loja da base oficial, com a tabela de desconto resolvida (correções do usuário já aplicadas). */
  storeTabelas: StoreTabela[]
}

/** Deriva o relatório de qualidade e os registros processados a partir do estado de upload — usado por qualquer tela que precise dos dados já cruzados. */
export function useAnalysisData(): AnalysisData {
  const fidelidade = useUploadStore((state) => state.fidelidade)
  const limite = useUploadStore((state) => state.limite)
  const storeDirectoryEntries = useStoreDirectoryStore((state) => state.entries)
  const overrides = useStoreOverridesStore((state) => state.overrides)

  const bothReady = fidelidade.status === 'pronto' && limite.status === 'pronto'

  const qualityReport = useMemo(() => {
    if (!bothReady || !fidelidade.result || !limite.result) return null
    return buildDataQualityReport(fidelidade.result, limite.result)
  }, [bothReady, fidelidade.result, limite.result])

  const records = useMemo(() => {
    if (!qualityReport) return null
    return buildDiscountRecords(qualityReport.allPairs)
  }, [qualityReport])

  const storeAssignments = useMemo(
    () => [...(fidelidade.result?.storeAssignments ?? []), ...(limite.result?.storeAssignments ?? [])],
    [fidelidade.result, limite.result],
  )

  const storeTabelas = useMemo(() => {
    if (storeDirectoryEntries.length === 0) return []
    const withOverrides = applyStoreOverrides(storeAssignments, overrides)
    return resolveStoreTabelas(storeDirectoryEntries, withOverrides)
  }, [storeDirectoryEntries, storeAssignments, overrides])

  return { bothReady, qualityReport, records, storeAssignments, storeTabelas }
}

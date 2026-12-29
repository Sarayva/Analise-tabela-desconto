import { useMemo } from 'react'
import { buildDiscountRecords } from '../domain/buildDiscountRecords'
import type { DiscountRecord, StoreTabela } from '../domain/types'
import { buildDataQualityReport, type DataQualityReport } from '../validation/buildDataQualityReport'
import { usePlanilhaStore } from './usePlanilhaStore'

export interface AnalysisData {
  qualityReport: DataQualityReport | null
  records: DiscountRecord[] | null
  /** Cada loja da aba LOJAS, com a tabela de desconto dela. */
  storeTabelas: StoreTabela[]
}

const NO_STORES: StoreTabela[] = []

/** Deriva o relatório de qualidade e os registros processados a partir da planilha — usado por qualquer tela que precise dos dados já cruzados. */
export function useAnalysisData(): AnalysisData {
  const data = usePlanilhaStore((state) => state.planilha?.data ?? null)

  const qualityReport = useMemo(() => (data ? buildDataQualityReport(data) : null), [data])
  const records = useMemo(() => (qualityReport ? buildDiscountRecords(qualityReport.allPairs) : null), [qualityReport])

  return { qualityReport, records, storeTabelas: data?.stores ?? NO_STORES }
}

import { useMemo } from 'react'
import { buildCityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { filterRecords } from '../../domain/filterRecords'
import { summarizeByCategory } from '../../domain/summarizeByCategory'
import { summarizeByCity } from '../../domain/summarizeByCity'
import { summarizeGapDistribution } from '../../domain/summarizeGapDistribution'
import { summarizeOverall } from '../../domain/summarizeOverall'
import type { DiscountRecord } from '../../domain/types'
import { useAnalysisData } from '../../state/useAnalysisData'
import { useFilterStore } from '../../state/useFilterStore'
import { useUploadStore } from '../../state/useUploadStore'
import type { AppSection } from '../../state/useNavigationStore'
import { ScreenHeader } from '../layout/ScreenHeader'
import { DataCheckSection } from '../quality/DataCheckSection'
import { AwaitingStoreSelection } from './AwaitingStoreSelection'
import { BulkAdjustmentScreen } from './BulkAdjustmentScreen'
import { CategoryAnalysisTable } from './CategoryAnalysisTable'
import { CityCategoryMatrixSection } from './CityCategoryMatrixSection'
import { CityRankingTable } from './CityRankingTable'
import { CorrectionOverview } from './CorrectionOverview'
import { DetailedRecordsTable } from './DetailedRecordsTable'
import { ExportButton } from './ExportButton'
import { FilterBar } from './FilterBar'
import { describeUploadDates } from './format'
import { GapByCityChart } from './GapByCityChart'
import { GapSummaryPreview } from './GapSummaryPreview'
import { InconsistencyCallout } from './InconsistencyCallout'
import { KpiList } from './KpiList'
import { MissingCategoriesSummary } from './MissingCategoriesSummary'
import { NoFilteredResults } from './NoFilteredResults'
import { StoreOverviewSection } from './StoreOverviewSection'

const RECORD_BASED_SECTIONS: AppSection[] = [
  'resumo',
  'ranking-cidades',
  'analise-categoria',
  'tabela-detalhada',
]

/** Comparam todas as cidades lado a lado: só o filtro de Categoria se aplica. */
const CITY_COMPARISON_SECTIONS: AppSection[] = ['matriz', 'categorias-ausentes']

/** Olham sempre as planilhas inteiras, então a barra de filtros não aparece. */
const UNFILTERED_SECTIONS: AppSection[] = ['ajuste-em-massa', 'conferencia']

interface DashboardProps {
  records: DiscountRecord[]
  activeSection: AppSection
}

/** Telas que dependem dos dados cruzados (Resumo, Comparar e Corrigir): aplica os filtros e mostra uma seção por vez, escolhida pelo menu lateral e pelas abas. */
export function Dashboard({ records, activeSection }: DashboardProps) {
  const city = useFilterStore((state) => state.city)
  const realCity = useFilterStore((state) => state.realCity)
  const storeCode = useFilterStore((state) => state.storeCode)
  const categoryCode = useFilterStore((state) => state.categoryCode)
  const situation = useFilterStore((state) => state.situation)

  const { storeTabelas } = useAnalysisData()
  const fidelityUploadedAt = useUploadStore((state) => state.fidelidade.uploadedAt)
  const limitUploadedAt = useUploadStore((state) => state.limite.uploadedAt)

  // Uma cidade com lojas em mais de uma tabela (hoje, só Maringá) fica sem
  // filtro efetivo (`city: null`) até uma loja específica ser escolhida —
  // ver resolveCityFilterSelection.ts. Enquanto isso, não mostra nenhum dado
  // (misturar tabelas diferentes numa média só seria enganoso), só o aviso.
  const awaitingStoreCity = storeCode === null && city === null ? realCity : null
  const awaitingStoreSelection = awaitingStoreCity !== null
  const isCityComparison = CITY_COMPARISON_SECTIONS.includes(activeSection)

  const fullMatrix = useMemo(() => buildCityCategoryMatrix(records), [records])

  // A Matriz e as Categorias ausentes existem pra comparar cidades/tabelas
  // lado a lado — por isso ignoram o filtro de Cidade/Loja do topo (que serve
  // pra focar numa loja específica nas outras telas) e sempre mostram todas.
  // Só a Categoria escopa as linhas; Situação não faz sentido aqui, pois
  // "ausente" (sem registro) e "não bate com a situação escolhida" (registro
  // filtrado) ficariam visualmente indistinguíveis.
  const recordsForMatrix = useMemo(
    () => filterRecords(records, { city: null, categoryCode, situation: null }),
    [records, categoryCode],
  )
  const matrix = useMemo(() => buildCityCategoryMatrix(recordsForMatrix), [recordsForMatrix])

  // O que está na tela é também o que o "Exportar para Excel" leva — por isso
  // a comparação entre cidades não pode herdar um filtro de cidade escondido.
  const recordsForAnalysis = useMemo(() => {
    if (isCityComparison) return recordsForMatrix
    return awaitingStoreSelection ? [] : filterRecords(records, { city, categoryCode, situation })
  }, [records, recordsForMatrix, isCityComparison, city, categoryCode, situation, awaitingStoreSelection])

  const gapSummary = useMemo(() => summarizeGapDistribution(recordsForAnalysis), [recordsForAnalysis])
  const overall = useMemo(() => summarizeOverall(recordsForAnalysis), [recordsForAnalysis])
  const citySummaries = useMemo(() => summarizeByCity(recordsForAnalysis), [recordsForAnalysis])
  const categorySummaries = useMemo(() => summarizeByCategory(recordsForAnalysis), [recordsForAnalysis])

  // O gráfico do Resumo ignora só o filtro de cidade: a escolhida é destacada
  // entre as outras, em vez de aparecer sozinha e sem comparação.
  const citySummariesForChart = useMemo(
    () => summarizeByCity(filterRecords(records, { city: null, categoryCode, situation })),
    [records, categoryCode, situation],
  )

  // O progresso da correção olha a cidade e a categoria filtradas, mas não a
  // situação: senão, filtrar por "Regular" mostraria que não há nada a corrigir.
  const recordsForCorrection = useMemo(
    () => (awaitingStoreSelection ? [] : filterRecords(records, { city, categoryCode, situation: null })),
    [records, city, categoryCode, awaitingStoreSelection],
  )

  const unmatchedCount = recordsForAnalysis.filter((record) => record.situation === 'sem_par').length

  const usesAllRecords = UNFILTERED_SECTIONS.includes(activeSection)
  // Este Excel leva os valores originais das planilhas; em Corrigir ele se
  // confundiria com o "Exportar tabela da cidade", que leva os ajustes.
  const isCorrectionSection = activeSection === 'tabela-detalhada' || usesAllRecords
  const isRecordBasedSection = RECORD_BASED_SECTIONS.includes(activeSection)

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader
        detail={
          fidelityUploadedAt && limitUploadedAt ? describeUploadDates(fidelityUploadedAt, limitUploadedAt) : undefined
        }
        actions={
          !isCorrectionSection &&
          recordsForAnalysis.length > 0 && (
            <ExportButton records={recordsForAnalysis} cities={citySummaries} categories={categorySummaries} />
          )
        }
      />

      {!usesAllRecords && (
        <FilterBar
          fullMatrix={fullMatrix}
          storeTabelas={storeTabelas}
          visibleRecords={recordsForAnalysis}
          totalCount={records.length}
          onlyCategory={isCityComparison}
        />
      )}

      {activeSection === 'conferencia' && <DataCheckSection />}

      {activeSection === 'ajuste-em-massa' && <BulkAdjustmentScreen allRecords={records} fullMatrix={fullMatrix} />}

      {activeSection === 'tabela-detalhada' && !awaitingStoreSelection && (
        <CorrectionOverview allRecords={records} recordsInScope={recordsForCorrection} filteredTabela={city} />
      )}

      {isRecordBasedSection &&
        (awaitingStoreCity !== null ? (
          <AwaitingStoreSelection realCity={awaitingStoreCity} />
        ) : recordsForAnalysis.length === 0 ? (
          <NoFilteredResults />
        ) : (
          <>
            {activeSection === 'resumo' && (
              <>
                <InconsistencyCallout
                  inconsistencies={gapSummary.bySituation.inconsistencia}
                  totalWithGap={gapSummary.totalWithGap}
                >
                  <KpiList
                    averageFidelity={overall.averageFidelity}
                    averageLimit={overall.averageLimit}
                    averageGap={gapSummary.averageGap}
                    unmatchedCount={unmatchedCount}
                  />
                </InconsistencyCallout>
                <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
                  <GapByCityChart cities={citySummariesForChart} storeTabelas={storeTabelas} />
                  <GapSummaryPreview summary={gapSummary} />
                </div>
                <StoreOverviewSection stores={storeTabelas} citySummaries={citySummaries} realCity={realCity} storeCode={storeCode} />
              </>
            )}

            {activeSection === 'ranking-cidades' && <CityRankingTable cities={citySummaries} storeTabelas={storeTabelas} />}

            {activeSection === 'analise-categoria' && <CategoryAnalysisTable categories={categorySummaries} />}

            {activeSection === 'tabela-detalhada' && (
              <DetailedRecordsTable records={recordsForAnalysis} recordsInScope={recordsForCorrection} />
            )}
          </>
        ))}

      {activeSection === 'matriz' && <CityCategoryMatrixSection matrix={matrix} storeTabelas={storeTabelas} />}

      {activeSection === 'categorias-ausentes' && <MissingCategoriesSummary matrix={matrix} />}
    </div>
  )
}

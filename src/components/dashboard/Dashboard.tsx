import { useMemo } from 'react'
import { buildCityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { findCommonCategories } from '../../domain/commonCategories'
import { filterRecords } from '../../domain/filterRecords'
import { summarizeByCategory } from '../../domain/summarizeByCategory'
import { summarizeByCity } from '../../domain/summarizeByCity'
import { summarizeGapDistribution } from '../../domain/summarizeGapDistribution'
import { summarizeOverall } from '../../domain/summarizeOverall'
import type { DiscountRecord } from '../../domain/types'
import { useAdjustedRecords } from '../../state/useAdjustedRecords'
import { useAnalysisData } from '../../state/useAnalysisData'
import { useCorrectionRecords } from '../../state/useCorrectionRecords'
import { useFilterStore } from '../../state/useFilterStore'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'
import { type AppSection, findScreenOfSection } from '../../state/useNavigationStore'
import { ScreenHeader } from '../layout/ScreenHeader'
import { DataCheckSection } from '../quality/DataCheckSection'
import { MissingDataNotice } from '../quality/MissingDataNotice'
import { AdjustmentsNotice } from './AdjustmentsNotice'
import { AwaitingStoreSelection } from './AwaitingStoreSelection'
import { BulkAdjustmentScreen } from './BulkAdjustmentScreen'
import { CategoryAnalysisTable } from './CategoryAnalysisTable'
import { CityCategoryMatrixSection } from './CityCategoryMatrixSection'
import { CityRankingTable } from './CityRankingTable'
import { CommonCategoriesNote } from './CommonCategoriesNote'
import { CorrectionOverview } from './CorrectionOverview'
import { DetailedRecordsTable } from './DetailedRecordsTable'
import { ExportButton } from './ExportButton'
import { FilterBar } from './FilterBar'
import { formatDate } from './format'
import { GapByCityChart } from './GapByCityChart'
import { GapSummaryPreview } from './GapSummaryPreview'
import { InconsistencyCallout } from './InconsistencyCallout'
import { KpiList } from './KpiList'
import { MissingCategoriesSummary } from './MissingCategoriesSummary'
import { NoFilteredResults } from './NoFilteredResults'
import { StoreOverviewSection } from './StoreOverviewSection'
import { TabelaComparisonSection } from './TabelaComparisonSection'

const RECORD_BASED_SECTIONS: AppSection[] = [
  'resumo',
  'ranking-cidades',
  'analise-categoria',
  'tabela-detalhada',
]

/** Compara todas as cidades lado a lado: só o filtro de Categoria se aplica. */
const CITY_COMPARISON_SECTIONS: AppSection[] = ['matriz']

/** Olham sempre a planilha inteira, então a barra de filtros não aparece. */
const UNFILTERED_SECTIONS: AppSection[] = ['comparar-tabelas', 'categorias-ausentes', 'ajuste-em-massa', 'conferencia']

/** Mostram médias por cidade lado a lado, que só se comparam nas mesmas categorias. */
const COMMON_AVERAGE_SECTIONS: AppSection[] = ['resumo', 'ranking-cidades']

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
  // Corrigir parte da planilha enviada e mostra o ajuste ao lado; Resumo e
  // Comparar mostram como ela fica depois dos ajustes.
  const isCorrectionScreen = findScreenOfSection(activeSection).id === 'corrigir'
  const correctionRecords = useCorrectionRecords(records)
  const adjusted = useAdjustedRecords(records, !isCorrectionScreen)
  const sourceRecords = isCorrectionScreen ? correctionRecords : adjusted.records
  const uploadedAt = usePlanilhaStore((state) => state.planilha?.uploadedAt)

  // Uma cidade com lojas em mais de uma tabela (hoje, só Maringá) fica sem
  // filtro efetivo (`city: null`) até uma loja específica ser escolhida —
  // ver resolveCityFilterSelection.ts. Enquanto isso, não mostra nenhum dado
  // (misturar tabelas diferentes numa média só seria enganoso), só o aviso.
  const awaitingStoreCity = storeCode === null && city === null ? realCity : null
  const awaitingStoreSelection = awaitingStoreCity !== null
  const isCityComparison = CITY_COMPARISON_SECTIONS.includes(activeSection)
  const usesAllRecords = UNFILTERED_SECTIONS.includes(activeSection)

  const fullMatrix = useMemo(() => buildCityCategoryMatrix(sourceRecords), [sourceRecords])

  // A Matriz existe pra comparar cidades/tabelas lado a lado — por isso
  // ignora o filtro de Cidade/Loja do topo (que serve pra focar numa loja
  // específica nas outras telas) e sempre mostra todas.
  // Só a Categoria escopa as linhas; Situação não faz sentido aqui, pois
  // "ausente" (sem registro) e "não bate com a situação escolhida" (registro
  // filtrado) ficariam visualmente indistinguíveis.
  const recordsForMatrix = useMemo(
    () => filterRecords(sourceRecords, { city: null, categoryCode, situation: null }),
    [sourceRecords, categoryCode],
  )
  const matrix = useMemo(() => buildCityCategoryMatrix(recordsForMatrix), [recordsForMatrix])

  // O que está na tela é também o que o "Exportar para Excel" leva — por isso
  // a comparação entre cidades não pode herdar um filtro de cidade escondido.
  const recordsForAnalysis = useMemo(() => {
    if (isCityComparison) return recordsForMatrix
    return awaitingStoreSelection ? [] : filterRecords(sourceRecords, { city, categoryCode, situation })
  }, [sourceRecords, recordsForMatrix, isCityComparison, city, categoryCode, situation, awaitingStoreSelection])

  const gapSummary = useMemo(() => summarizeGapDistribution(recordsForAnalysis), [recordsForAnalysis])
  const commonCategories = useMemo(() => findCommonCategories(sourceRecords), [sourceRecords])
  // O Resumo e o ranking comparam a média de uma cidade com a de outra. Com uma
  // categoria ou situação escolhida, o recorte já é o que a pessoa quer comparar.
  const averagedCategories =
    COMMON_AVERAGE_SECTIONS.includes(activeSection) &&
    categoryCode === null &&
    situation === null &&
    commonCategories.size > 0
      ? commonCategories
      : undefined
  const overall = useMemo(
    () =>
      summarizeOverall(
        averagedCategories
          ? recordsForAnalysis.filter((record) => averagedCategories.has(record.categoryCode))
          : recordsForAnalysis,
      ),
    [recordsForAnalysis, averagedCategories],
  )
  const citySummaries = useMemo(
    () => summarizeByCity(recordsForAnalysis, averagedCategories),
    [recordsForAnalysis, averagedCategories],
  )
  const categorySummaries = useMemo(() => summarizeByCategory(recordsForAnalysis), [recordsForAnalysis])

  // O gráfico do Resumo ignora só o filtro de cidade: a escolhida é destacada
  // entre as outras, em vez de aparecer sozinha e sem comparação.
  const citySummariesForChart = useMemo(
    () => summarizeByCity(filterRecords(sourceRecords, { city: null, categoryCode, situation }), averagedCategories),
    [sourceRecords, categoryCode, situation, averagedCategories],
  )

  // O progresso da correção olha a cidade e a categoria filtradas, mas não a
  // situação: senão, filtrar por "Regular" mostraria que não há nada a corrigir.
  const recordsForCorrection = useMemo(
    () => (awaitingStoreSelection ? [] : filterRecords(correctionRecords, { city, categoryCode, situation: null })),
    [correctionRecords, city, categoryCode, awaitingStoreSelection],
  )

  const unmatchedCount = recordsForAnalysis.filter((record) => record.situation === 'sem_par').length

  // Em Corrigir este Excel se confundiria com o "Exportar planilha corrigida". A
  // comparação entre tabelas tem a própria exportação.
  const hasOwnExport = activeSection === 'tabela-detalhada' || usesAllRecords
  const isRecordBasedSection = RECORD_BASED_SECTIONS.includes(activeSection)

  const commonCategoriesNote = averagedCategories && averagedCategories.size < fullMatrix.categories.length && (
    <CommonCategoriesNote commonCount={averagedCategories.size} totalCount={fullMatrix.categories.length} />
  )

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader
        detail={uploadedAt && `Planilha enviada em ${formatDate(uploadedAt)}`}
        actions={
          !hasOwnExport &&
          recordsForAnalysis.length > 0 && (
            <ExportButton records={recordsForAnalysis} cities={citySummaries} categories={categorySummaries} />
          )
        }
      />

      <AdjustmentsNotice count={adjusted.changes.length} />

      {activeSection === 'resumo' && <MissingDataNotice />}

      {!usesAllRecords && (
        <FilterBar
          fullMatrix={fullMatrix}
          storeTabelas={storeTabelas}
          visibleRecords={recordsForAnalysis}
          totalCount={sourceRecords.length}
          onlyCategory={isCityComparison}
        />
      )}

      {activeSection === 'conferencia' && <DataCheckSection />}

      {activeSection === 'ajuste-em-massa' && <BulkAdjustmentScreen allRecords={correctionRecords} fullMatrix={fullMatrix} />}

      {activeSection === 'tabela-detalhada' && !awaitingStoreSelection && (
        <CorrectionOverview allRecords={correctionRecords} recordsInScope={recordsForCorrection} filteredTabela={city} />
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
                    averageGap={overall.averageGap}
                    unmatchedCount={unmatchedCount}
                  />
                </InconsistencyCallout>
                {commonCategoriesNote}
                <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
                  <GapByCityChart cities={citySummariesForChart} storeTabelas={storeTabelas} />
                  <GapSummaryPreview summary={gapSummary} />
                </div>
                <StoreOverviewSection stores={storeTabelas} citySummaries={citySummaries} realCity={realCity} storeCode={storeCode} />
              </>
            )}

            {activeSection === 'ranking-cidades' && (
              <CityRankingTable cities={citySummaries} storeTabelas={storeTabelas}>
                {commonCategoriesNote && <div className="mt-3">{commonCategoriesNote}</div>}
              </CityRankingTable>
            )}

            {activeSection === 'analise-categoria' && <CategoryAnalysisTable categories={categorySummaries} />}

            {activeSection === 'tabela-detalhada' && (
              <DetailedRecordsTable records={recordsForAnalysis} recordsInScope={recordsForCorrection} />
            )}
          </>
        ))}

      {activeSection === 'comparar-tabelas' && <TabelaComparisonSection records={sourceRecords} />}

      {activeSection === 'matriz' && <CityCategoryMatrixSection matrix={matrix} storeTabelas={storeTabelas} />}

      {activeSection === 'categorias-ausentes' && <MissingCategoriesSummary allRecords={correctionRecords} />}
    </div>
  )
}

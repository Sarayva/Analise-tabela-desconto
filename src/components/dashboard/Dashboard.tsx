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
import { APP_SECTIONS, type AppSection } from '../../state/useNavigationStore'
import { AwaitingStoreSelection } from './AwaitingStoreSelection'
import { BulkAdjustmentScreen } from './BulkAdjustmentScreen'
import { CategoryAnalysisTable } from './CategoryAnalysisTable'
import { CityCategoryMatrixSection } from './CityCategoryMatrixSection'
import { CityRankingTable } from './CityRankingTable'
import { DetailedRecordsTable } from './DetailedRecordsTable'
import { ExportButton } from './ExportButton'
import { FilterBar } from './FilterBar'
import { GapSummaryPreview } from './GapSummaryPreview'
import { KpiCards } from './KpiCards'
import { MissingCategoriesSummary } from './MissingCategoriesSummary'
import { NoFilteredResults } from './NoFilteredResults'
import { StoreOverviewSection } from './StoreOverviewSection'
import { TabelasComInconsistenciaExport } from './TabelasComInconsistenciaExport'

const RECORD_BASED_SECTIONS: AppSection[] = [
  'visao-geral',
  'ranking-cidades',
  'analise-categoria',
  'tabela-detalhada',
]

interface DashboardProps {
  records: DiscountRecord[]
  activeSection: AppSection
}

/** Dashboard executivo: filtros, visão geral, ranking de cidades, análise por categoria e matriz — mostra uma seção por vez, escolhida pelo menu lateral. */
export function Dashboard({ records, activeSection }: DashboardProps) {
  const city = useFilterStore((state) => state.city)
  const realCity = useFilterStore((state) => state.realCity)
  const storeCode = useFilterStore((state) => state.storeCode)
  const categoryCode = useFilterStore((state) => state.categoryCode)
  const situation = useFilterStore((state) => state.situation)

  const { storeTabelas } = useAnalysisData()

  // Uma cidade com lojas em mais de uma tabela (hoje, só Maringá) fica sem
  // filtro efetivo (`city: null`) até uma loja específica ser escolhida —
  // ver resolveCityFilterSelection.ts. Enquanto isso, não mostra nenhum dado
  // (misturar tabelas diferentes numa média só seria enganoso), só o aviso.
  const awaitingStoreCity = storeCode === null && city === null ? realCity : null
  const awaitingStoreSelection = awaitingStoreCity !== null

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

  const recordsForAnalysis = useMemo(
    () => (awaitingStoreSelection ? [] : filterRecords(records, { city, categoryCode, situation })),
    [records, city, categoryCode, situation, awaitingStoreSelection],
  )

  const gapSummary = useMemo(() => summarizeGapDistribution(recordsForAnalysis), [recordsForAnalysis])
  const overall = useMemo(() => summarizeOverall(recordsForAnalysis), [recordsForAnalysis])
  const citySummaries = useMemo(() => summarizeByCity(recordsForAnalysis), [recordsForAnalysis])
  const categorySummaries = useMemo(() => summarizeByCategory(recordsForAnalysis), [recordsForAnalysis])

  const totalCities = new Set(recordsForAnalysis.map((record) => record.city)).size
  const totalCategories = new Set(recordsForAnalysis.map((record) => record.categoryCode)).size
  const unmatchedCount = recordsForAnalysis.filter((record) => record.situation === 'sem_par').length

  const sectionTitle = APP_SECTIONS.find((section) => section.id === activeSection)?.label ?? 'Dashboard'
  const isRecordBasedSection = RECORD_BASED_SECTIONS.includes(activeSection)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{sectionTitle}</h2>
        {activeSection !== 'ajuste-em-massa' && recordsForAnalysis.length > 0 && (
          <ExportButton records={recordsForAnalysis} cities={citySummaries} categories={categorySummaries} />
        )}
      </div>

      {activeSection !== 'ajuste-em-massa' && (
        <FilterBar
          fullMatrix={fullMatrix}
          storeTabelas={storeTabelas}
          visibleCount={recordsForAnalysis.length}
          totalCount={records.length}
        />
      )}

      {activeSection === 'ajuste-em-massa' && <BulkAdjustmentScreen allRecords={records} fullMatrix={fullMatrix} />}

      {activeSection === 'tabela-detalhada' && <TabelasComInconsistenciaExport allRecords={records} />}

      {isRecordBasedSection &&
        (awaitingStoreCity !== null ? (
          <AwaitingStoreSelection realCity={awaitingStoreCity} />
        ) : recordsForAnalysis.length === 0 ? (
          <NoFilteredResults />
        ) : (
          <>
            {activeSection === 'visao-geral' && (
              <>
                <KpiCards
                  totalCities={totalCities}
                  totalCategories={totalCategories}
                  totalRecords={recordsForAnalysis.length}
                  averageFidelity={overall.averageFidelity}
                  averageLimit={overall.averageLimit}
                  averageGap={gapSummary.averageGap}
                  inconsistencyCount={gapSummary.bySituation.inconsistencia.count}
                  unmatchedCount={unmatchedCount}
                />
                <GapSummaryPreview summary={gapSummary} />
                <StoreOverviewSection stores={storeTabelas} citySummaries={citySummaries} realCity={realCity} storeCode={storeCode} />
              </>
            )}

            {activeSection === 'ranking-cidades' && <CityRankingTable cities={citySummaries} storeTabelas={storeTabelas} />}

            {activeSection === 'analise-categoria' && <CategoryAnalysisTable categories={categorySummaries} />}

            {activeSection === 'tabela-detalhada' && <DetailedRecordsTable records={recordsForAnalysis} />}
          </>
        ))}

      {activeSection === 'matriz' && <CityCategoryMatrixSection matrix={matrix} storeTabelas={storeTabelas} />}

      {activeSection === 'categorias-ausentes' && <MissingCategoriesSummary matrix={matrix} />}
    </div>
  )
}

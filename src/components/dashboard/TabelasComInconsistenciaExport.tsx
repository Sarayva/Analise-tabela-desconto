import { useMemo, useState } from 'react'
import { classifyGapSituation } from '../../domain/classifyGapSituation'
import { adjustmentKey, resolveAdjustedValues } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { exportTabelaToExcel } from '../../export/exportTabelaToExcel'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'

interface TabelasComInconsistenciaExportProps {
  /** Todos os registros, sem filtro — a tabela exportada é sempre completa, independente do que está filtrado na tela. */
  allRecords: DiscountRecord[]
}

/**
 * Lista as tabelas (cidades) que têm pelo menos uma inconsistência, com um
 * botão pra exportar a tabela COMPLETA daquela cidade (todas as categorias,
 * não só as inconsistentes) já com os ajustes da Tabela detalhada aplicados
 * — pronta pra virar a nova planilha de referência.
 */
export function TabelasComInconsistenciaExport({ allRecords }: TabelasComInconsistenciaExportProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const [exportingTabela, setExportingTabela] = useState<string | null>(null)
  const [errorTabela, setErrorTabela] = useState<string | null>(null)

  // Lista tabelas que TINHAM alguma inconsistência no arquivo original (pra
  // não sumir a linha nem o botão de exportar assim que a última for
  // corrigida), mas mostra a contagem ATUAL — recalculada com os ajustes —
  // pra não parecer que ainda falta corrigir algo que você já corrigiu.
  const tabelasComInconsistencia = useMemo(() => {
    const originalTabelas = new Set<string>()
    const currentCounts = new Map<string, number>()
    for (const record of allRecords) {
      if (record.situation === 'inconsistencia') {
        originalTabelas.add(record.city)
      }
      const adjustment = adjustments[adjustmentKey(record.city, record.categoryCode)]
      const adjusted = resolveAdjustedValues(record, adjustment)
      if (adjusted.gap !== null && classifyGapSituation(adjusted.gap) === 'inconsistencia') {
        currentCounts.set(record.city, (currentCounts.get(record.city) ?? 0) + 1)
      }
    }
    return Array.from(originalTabelas)
      .map((tabela) => ({ tabela, count: currentCounts.get(tabela) ?? 0 }))
      .sort((a, b) => tabelaDisplayLabel(a.tabela).localeCompare(tabelaDisplayLabel(b.tabela), 'pt-BR'))
  }, [allRecords, adjustments])

  if (tabelasComInconsistencia.length === 0) return null

  async function handleExport(tabela: string) {
    setExportingTabela(tabela)
    setErrorTabela(null)
    try {
      await exportTabelaToExcel(tabela, allRecords, adjustments)
    } catch {
      setErrorTabela(tabela)
    } finally {
      setExportingTabela(null)
    }
  }

  const pendingCount = tabelasComInconsistencia.filter((t) => t.count > 0).length

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <h3 className="text-sm font-semibold text-amber-800">
        {pendingCount > 0 ? `${pendingCount} tabela(s) com inconsistência` : 'Todas as inconsistências corrigidas'}
      </h3>
      <p className="mt-1 text-xs text-amber-700">
        Exporta a tabela completa da cidade (todas as categorias, não só as inconsistentes) com os ajustes que você
        fizer abaixo já aplicados — pronta pra substituir a planilha de referência.
      </p>
      <ul className="mt-3 flex flex-col divide-y divide-amber-100">
        {tabelasComInconsistencia.map(({ tabela, count }) => (
          <li key={tabela} className="flex items-center justify-between gap-3 py-2">
            <span className="text-sm text-slate-700">
              {tabelaDisplayLabel(tabela)}{' '}
              {count > 0 ? (
                <span className="text-xs text-amber-700">
                  ({count} inconsistência{count > 1 ? 's' : ''})
                </span>
              ) : (
                <span className="text-xs text-emerald-700">✓ corrigido</span>
              )}
            </span>
            <div className="flex items-center gap-2">
              {errorTabela === tabela && <span className="text-xs text-red-600">Erro ao gerar. Tente de novo.</span>}
              <button
                type="button"
                onClick={() => handleExport(tabela)}
                disabled={exportingTabela === tabela}
                className="whitespace-nowrap rounded-md border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
              >
                {exportingTabela === tabela ? 'Gerando...' : 'Exportar Excel'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

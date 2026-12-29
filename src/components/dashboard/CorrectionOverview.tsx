import { useMemo, useState } from 'react'
import { analyzeMissingCategories } from '../../domain/analyzeMissingCategories'
import {
  type CorrectionProgress,
  summarizeCorrectionProgress,
  summarizeCorrectionProgressByCity,
} from '../../domain/correctionProgress'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { exportPlanilhaToExcel } from '../../export/exportPlanilhaToExcel'
import { exportTabelaToExcel } from '../../export/exportTabelaToExcel'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { useNavigationStore } from '../../state/useNavigationStore'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'
import { formatCount } from './format'

interface CorrectionOverviewProps {
  /** Todos os registros, sem filtro — a tabela exportada é sempre completa, independente do que está filtrado na tela. */
  allRecords: DiscountRecord[]
  /** Registros da cidade e da categoria filtradas, em qualquer situação: o universo do contador. */
  recordsInScope: DiscountRecord[]
  /** Tabela filtrada na tela, que já vem escolhida para exportar. */
  filteredTabela: string | null
}

/** Quanto das inconsistências já foi corrigido e os botões para levar os ajustes para o Excel. */
export function CorrectionOverview({ allRecords, recordsInScope, filteredTabela }: CorrectionOverviewProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const progress = useMemo(
    () => summarizeCorrectionProgress(recordsInScope, adjustments),
    [recordsInScope, adjustments],
  )

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5 rounded-lg border border-line bg-surface p-5">
      <div className="min-w-0 flex-1 basis-72">
        <ProgressSummary progress={progress} />
        <MissingCategoriesNotice allRecords={allRecords} />
      </div>
      {/* A key faz a escolha acompanhar o filtro de cidade quando ele muda. */}
      <AdjustedExport key={filteredTabela ?? ''} allRecords={allRecords} initialTabela={filteredTabela ?? ''} />
    </div>
  )
}

function ProgressSummary({ progress }: { progress: CorrectionProgress }) {
  const { total, corrected, createdByAdjustment } = progress

  return (
    <div>
      {total === 0 ? (
        <p className="text-base font-semibold text-ink">Nenhuma inconsistência na planilha para este filtro</p>
      ) : (
        <>
          <p className="text-base text-ink-2">
            <span className="mr-1 text-4xl font-bold tracking-tight text-ink">{formatCount(corrected)}</span> de {formatCount(total)}{' '}
            {total === 1 ? 'inconsistência corrigida' : 'inconsistências corrigidas'}
          </p>
          <div
            role="progressbar"
            aria-label="Inconsistências corrigidas"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={corrected}
            className="mt-2 h-2 max-w-md overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-status-good" style={{ width: `${(corrected / total) * 100}%` }} />
          </div>
        </>
      )}
      {createdByAdjustment > 0 && (
        <p className="mt-2 text-sm font-medium text-danger">
          {createdByAdjustment === 1
            ? '1 inconsistência nova criada por um ajuste'
            : `${formatCount(createdByAdjustment)} inconsistências novas criadas por ajustes`}
        </p>
      )}
    </div>
  )
}

/** Olha todas as tabelas, mesmo com filtro: só dá para saber o que falta comparando com as outras. */
function MissingCategoriesNotice({ allRecords }: { allRecords: DiscountRecord[] }) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const count = useMemo(
    () => analyzeMissingCategories(allRecords, adjustments).incompleteCategories.length,
    [allRecords, adjustments],
  )
  if (count === 0) return null

  return (
    <p className="mt-4 text-sm text-warn">
      <span aria-hidden="true">⚠ </span>
      {count === 1
        ? '1 categoria não está em todas as tabelas.'
        : `${formatCount(count)} categorias não estão em todas as tabelas.`}{' '}
      <button type="button" onClick={() => setActiveSection('categorias-ausentes')} className="link">
        Ver onde faltam
      </button>
    </p>
  )
}

function describeTabela(tabela: string, { total, remaining }: CorrectionProgress): string {
  const label = tabelaDisplayLabel(tabela)
  if (remaining > 0) return `${label} (${remaining} para corrigir)`
  return total > 0 ? `${label} (✓ corrigida)` : label
}

/** Leva os ajustes para o Excel: a planilha inteira, no formato em que foi enviada, ou só a tabela de uma cidade. */
function AdjustedExport({ allRecords, initialTabela }: { allRecords: DiscountRecord[]; initialTabela: string }) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const planilha = usePlanilhaStore((state) => state.planilha)
  const [tabela, setTabela] = useState(initialTabela)
  const [status, setStatus] = useState<'ocioso' | 'exportando' | 'erro'>('ocioso')

  const options = useMemo(
    () =>
      Array.from(summarizeCorrectionProgressByCity(allRecords, adjustments))
        .map(([value, progress]) => ({ value, label: describeTabela(value, progress) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
    [allRecords, adjustments],
  )

  async function runExport(exportFile: () => Promise<void>) {
    setStatus('exportando')
    try {
      await exportFile()
      setStatus('ocioso')
    } catch {
      setStatus('erro')
    }
  }

  return (
    <div className="max-w-md">
      <button
        type="button"
        onClick={() => planilha && runExport(() => exportPlanilhaToExcel(planilha.file, planilha.data, adjustments))}
        disabled={!planilha || status === 'exportando'}
        className="rounded-md bg-accent-solid px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-solid-hover disabled:opacity-40"
      >
        {status === 'exportando' ? 'Gerando...' : 'Exportar planilha corrigida'}
      </button>
      <p className="mt-2 text-xs text-muted">
        A planilha que você enviou, com todas as cidades e abas, já com os seus ajustes.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Ou só uma cidade
          <select
            value={tabela}
            onChange={(event) => {
              setTabela(event.target.value)
              setStatus('ocioso')
            }}
            className="w-60 rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink-2"
          >
            <option value="" disabled>
              Selecionar...
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => runExport(() => exportTabelaToExcel(tabela, allRecords, adjustments))}
          disabled={tabela === '' || status === 'exportando'}
          className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle disabled:opacity-40"
        >
          Exportar cidade
        </button>
      </div>
      {status === 'erro' && (
        <p role="alert" className="mt-1 text-xs text-danger">
          Não foi possível gerar o arquivo. Tente de novo.
        </p>
      )}
    </div>
  )
}

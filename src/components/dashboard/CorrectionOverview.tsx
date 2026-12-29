import { useMemo, useState } from 'react'
import {
  type CorrectionProgress,
  summarizeCorrectionProgress,
  summarizeCorrectionProgressByCity,
} from '../../domain/correctionProgress'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { exportTabelaToExcel } from '../../export/exportTabelaToExcel'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { formatCount } from './format'

interface CorrectionOverviewProps {
  /** Todos os registros, sem filtro — a tabela exportada é sempre completa, independente do que está filtrado na tela. */
  allRecords: DiscountRecord[]
  /** Registros da cidade e da categoria filtradas, em qualquer situação: o universo do contador. */
  recordsInScope: DiscountRecord[]
  /** Tabela filtrada na tela, que já vem escolhida para exportar. */
  filteredTabela: string | null
}

/** Quanto das inconsistências já foi corrigido e o botão para levar os ajustes de uma cidade para o Excel. */
export function CorrectionOverview({ allRecords, recordsInScope, filteredTabela }: CorrectionOverviewProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const progress = useMemo(
    () => summarizeCorrectionProgress(recordsInScope, adjustments),
    [recordsInScope, adjustments],
  )

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5 rounded-lg border border-line bg-surface p-5">
      <ProgressSummary progress={progress} />
      {/* A key faz a escolha acompanhar o filtro de cidade quando ele muda. */}
      <TabelaExport key={filteredTabela ?? ''} allRecords={allRecords} initialTabela={filteredTabela ?? ''} />
    </div>
  )
}

function ProgressSummary({ progress }: { progress: CorrectionProgress }) {
  const { total, corrected, createdByAdjustment } = progress

  return (
    <div className="min-w-0 flex-1 basis-72">
      {total === 0 ? (
        <p className="text-base font-semibold text-ink">Nenhuma inconsistência nas planilhas para este filtro</p>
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

function describeTabela(tabela: string, { total, remaining }: CorrectionProgress): string {
  const label = tabelaDisplayLabel(tabela)
  if (remaining > 0) return `${label} (${remaining} para corrigir)`
  return total > 0 ? `${label} (✓ corrigida)` : label
}

/** Exporta a tabela completa de uma cidade (todas as categorias) já com os ajustes, pronta para virar a nova planilha de referência. */
function TabelaExport({ allRecords, initialTabela }: { allRecords: DiscountRecord[]; initialTabela: string }) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const [tabela, setTabela] = useState(initialTabela)
  const [status, setStatus] = useState<'ocioso' | 'exportando' | 'erro'>('ocioso')

  const options = useMemo(
    () =>
      Array.from(summarizeCorrectionProgressByCity(allRecords, adjustments))
        .map(([value, progress]) => ({ value, label: describeTabela(value, progress) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
    [allRecords, adjustments],
  )

  async function handleExport() {
    setStatus('exportando')
    try {
      await exportTabelaToExcel(tabela, allRecords, adjustments)
      setStatus('ocioso')
    } catch {
      setStatus('erro')
    }
  }

  return (
    <div className="max-w-md">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Tabela para exportar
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
          onClick={handleExport}
          disabled={tabela === '' || status === 'exportando'}
          className="rounded-md bg-accent-solid px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-solid-hover disabled:opacity-40"
        >
          {status === 'exportando' ? 'Gerando...' : 'Exportar tabela da cidade'}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">
        Leva todas as categorias da cidade, já com os seus ajustes, para substituir a planilha de referência.
      </p>
      {status === 'erro' && (
        <p role="alert" className="mt-1 text-xs text-danger">
          Não foi possível gerar o arquivo. Tente de novo.
        </p>
      )}
    </div>
  )
}

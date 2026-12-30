import { type FormEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { applyAdjustments } from '../../domain/applyAdjustments'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { buildTabelaReports, type ReportKind, type TabelaReport } from '../../export/buildTabelaReports'
import { exportPlanilhaToExcel } from '../../export/exportPlanilhaToExcel'
import { exportTabelaReports } from '../../export/exportTabelaReports'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { useAnalysisData } from '../../state/useAnalysisData'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'
import { formatCount } from './format'

type ExportKind = ReportKind | 'planilha'

const REPORT_OPTIONS: { kind: ReportKind; label: string; description: string }[] = [
  { kind: 'ajustes', label: 'Só o que ajustei', description: 'As linhas que você mudou, com o valor novo.' },
  {
    kind: 'antes-e-depois',
    label: 'Antes e depois',
    description: 'As mesmas linhas, com o valor antigo, o novo e a diferença.',
  },
  {
    kind: 'pendencias',
    label: 'O que está errado',
    description: 'O que ainda falta: Fidelidade maior que o Limite e categorias ausentes.',
  },
  {
    kind: 'corrigidas',
    label: 'Tabelas corrigidas',
    description: 'Todas as categorias, já com os seus ajustes.',
  },
]

const countRows = (reports: TabelaReport[]) => reports.reduce((total, { rows }) => total + rows.length, 0)

/** Pergunta o que exportar e de quais tabelas. */
export function ExportDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="export-title"
      className="m-auto max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-line bg-surface p-6 text-left text-ink shadow-2xl backdrop:bg-black/25"
    >
      <div className="flex items-start justify-between gap-4">
        <h3 id="export-title" className="text-xl font-semibold tracking-tight text-ink">
          O que você quer exportar?
        </h3>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Fechar"
          className="-mt-1 -mr-2 rounded-md px-2.5 py-1 text-xl leading-none text-ink-2 hover:bg-subtle"
        >
          ×
        </button>
      </div>
      <ExportForm />
    </dialog>
  )
}

function ExportForm() {
  const { records } = useAnalysisData()
  const planilha = usePlanilhaStore((state) => state.planilha)
  const adjustments = useAdjustmentsStore((state) => state.adjustments)

  const reportsByKind = useMemo(() => {
    const adjusted = applyAdjustments(records ?? [], adjustments)
    return Object.fromEntries(REPORT_OPTIONS.map(({ kind }) => [kind, buildTabelaReports(kind, adjusted)])) as Record<
      ReportKind,
      TabelaReport[]
    >
  }, [records, adjustments])

  const [kind, setKind] = useState<ExportKind>(reportsByKind.ajustes.length > 0 ? 'ajustes' : 'corrigidas')
  // Guarda as desmarcadas: ao trocar de opção, uma tabela que só aparece na outra já vem marcada.
  const [excludedTabelas, setExcludedTabelas] = useState<ReadonlySet<string>>(new Set())
  const [status, setStatus] = useState<'ocioso' | 'exportando' | 'pronto' | 'erro'>('ocioso')

  const reports = kind === 'planilha' ? [] : reportsByKind[kind]
  const chosenReports = reports.filter(({ tabela }) => !excludedTabelas.has(tabela))
  const canExport = planilha !== null && (kind === 'planilha' || chosenReports.length > 0)

  function changeKind(next: ExportKind) {
    setKind(next)
    setStatus('ocioso')
  }

  function changeTabelas(tabelas: string[], isIncluded: boolean) {
    const next = new Set(excludedTabelas)
    for (const tabela of tabelas) {
      if (isIncluded) next.delete(tabela)
      else next.add(tabela)
    }
    setExcludedTabelas(next)
    setStatus('ocioso')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!planilha || !canExport) return
    setStatus('exportando')
    try {
      if (kind === 'planilha') await exportPlanilhaToExcel(planilha.file, planilha.data, adjustments)
      else await exportTabelaReports(kind, chosenReports, planilha.data.tabelas)
      setStatus('pronto')
    } catch {
      setStatus('erro')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="mt-4 flex flex-col gap-2">
        <legend className="sr-only">O que exportar</legend>
        {REPORT_OPTIONS.map((option) => (
          <KindOption
            key={option.kind}
            {...option}
            count={countRows(reportsByKind[option.kind])}
            isSelected={kind === option.kind}
            onSelect={() => changeKind(option.kind)}
          />
        ))}
        <KindOption
          kind="planilha"
          label="Planilha para reenviar"
          description="O arquivo no formato que você enviou, já corrigido, para subir de novo na tela Dados."
          isSelected={kind === 'planilha'}
          onSelect={() => changeKind('planilha')}
        />
      </fieldset>

      {kind !== 'planilha' && (
        <TabelaPicker reports={reports} excludedTabelas={excludedTabelas} onChange={changeTabelas} />
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p role="status" className={`text-sm ${status === 'pronto' ? 'font-medium text-ok' : 'text-muted'}`}>
          {status === 'pronto' ? '✓ Arquivo baixado.' : describeFile(kind, chosenReports)}
        </p>
        <button
          type="submit"
          disabled={!canExport || status === 'exportando'}
          className="rounded-md bg-accent-solid px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-solid-hover disabled:opacity-40"
        >
          {status === 'exportando' ? 'Gerando...' : 'Baixar Excel'}
        </button>
      </div>
      {status === 'erro' && (
        <p role="alert" className="mt-2 text-sm text-danger">
          Não foi possível gerar o arquivo. Tente de novo.
        </p>
      )}
    </form>
  )
}

function describeFile(kind: ExportKind, reports: TabelaReport[]): string {
  if (kind === 'planilha') return 'Um arquivo com todas as tabelas.'
  if (reports.length === 0) return 'Escolha ao menos uma tabela.'
  const lines = countRows(reports)
  return `Um arquivo com ${reports.length === 1 ? '1 aba' : `${reports.length} abas`} e ${lines === 1 ? '1 linha' : `${formatCount(lines)} linhas`}.`
}

interface KindOptionProps {
  kind: ExportKind
  label: string
  description: string
  /** Quantas linhas a opção tem; com zero, não dá para escolher. */
  count?: number
  isSelected: boolean
  onSelect: () => void
}

function KindOption({ kind, label, description, count, isSelected, onSelect }: KindOptionProps) {
  const isEmpty = count === 0
  return (
    <label
      className={`flex items-start gap-3 rounded-lg border px-4 py-2.5 ${
        isSelected ? 'border-ink bg-subtle' : 'border-line'
      } ${isEmpty ? 'opacity-50' : 'cursor-pointer hover:bg-subtle'}`}
    >
      <input
        type="radio"
        name="export-kind"
        value={kind}
        checked={isSelected}
        disabled={isEmpty}
        onChange={onSelect}
        className="mt-1 accent-accent-solid"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-sm text-muted">{description}</span>
      </span>
      {count !== undefined && (
        <span className="text-sm text-ink-2 tabular-nums">{isEmpty ? 'Nada' : formatCount(count)}</span>
      )}
    </label>
  )
}

interface TabelaPickerProps {
  reports: TabelaReport[]
  excludedTabelas: ReadonlySet<string>
  onChange: (tabelas: string[], isIncluded: boolean) => void
}

function TabelaPicker({ reports, excludedTabelas, onChange }: TabelaPickerProps) {
  const tabelas = reports.map(({ tabela }) => tabela)
  const areAllIncluded = tabelas.every((tabela) => !excludedTabelas.has(tabela))

  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold text-ink">Tabelas, uma por aba</legend>
      <button type="button" onClick={() => onChange(tabelas, !areAllIncluded)} className="mt-1 text-sm link">
        {areAllIncluded ? 'Desmarcar todas' : 'Marcar todas'}
      </button>
      <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
        {reports.map(({ tabela, rows }) => (
          <label key={tabela} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 text-sm hover:bg-subtle">
            <input
              type="checkbox"
              checked={!excludedTabelas.has(tabela)}
              onChange={(event) => onChange([tabela], event.target.checked)}
              className="accent-accent-solid"
            />
            <span className="min-w-0 flex-1 truncate text-ink">{tabelaDisplayLabel(tabela)}</span>
            <span className="text-muted tabular-nums">{formatCount(rows.length)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

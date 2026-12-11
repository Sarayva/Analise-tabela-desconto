import { useMemo, useState } from 'react'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { type AdjustmentBase, computeBulkAdjustment } from '../../domain/computeBulkAdjustment'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { exportTabelaToExcel } from '../../export/exportTabelaToExcel'
import { useAdjustmentsStore, useHistoryCapacity } from '../../state/useAdjustmentsStore'
import { useAuthorName } from '../../state/useAuthorStore'
import { AuthorRequiredNotice } from './AuthorRequiredNotice'
import { formatCount, formatPercentage } from './format'
import { HistoryCapacityNotice } from './HistoryCapacityNotice'
import { TrendIndicator } from './TrendIndicator'

interface BulkAdjustmentScreenProps {
  /** Todos os registros, sem filtro — o ajuste em massa sempre olha a tabela inteira, independente do que está filtrado em outras telas. */
  allRecords: DiscountRecord[]
  fullMatrix: CityCategoryMatrix
}

const BASE_LABEL: Record<AdjustmentBase, string> = { fidelidade: 'Fidelidade', limite: 'Limite' }

function otherBase(base: AdjustmentBase): AdjustmentBase {
  return base === 'fidelidade' ? 'limite' : 'fidelidade'
}

/**
 * Define um GAP e aplica de uma vez pra todas as categorias de uma tabela,
 * em vez de ajustar categoria por categoria na Tabela detalhada. A base
 * escolhida (Fidelidade ou Limite) é editável aqui mesmo — categorias sem
 * valor original (só existem num dos dois arquivos) aparecem no topo da
 * lista pra você preencher; qualquer valor que você editar nesta tela vira
 * a base usada no cálculo do GAP (no lugar do original), e é isso que fica
 * salvo ao aplicar — sem reaproveitar ajustes antigos feitos em outra hora.
 */
export function BulkAdjustmentScreen({ allRecords, fullMatrix }: BulkAdjustmentScreenProps) {
  const [tabela, setTabela] = useState('')
  const [base, setBase] = useState<AdjustmentBase>('fidelidade')
  const [gapText, setGapText] = useState('')
  const [baseOverrideTexts, setBaseOverrideTexts] = useState<Record<number, string>>({})
  const [appliedCount, setAppliedCount] = useState<number | null>(null)
  const [exportStatus, setExportStatus] = useState<'ocioso' | 'exportando' | 'erro'>('ocioso')

  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const applyBulkAdjustments = useAdjustmentsStore((state) => state.applyBulkAdjustments)
  const authorName = useAuthorName()
  const historyCapacity = useHistoryCapacity()

  const tabelaOptions = useMemo(
    () =>
      fullMatrix.cities
        .map((city) => ({ value: city, label: tabelaDisplayLabel(city) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
    [fullMatrix.cities],
  )

  function handleTabelaChange(value: string) {
    setTabela(value)
    setBaseOverrideTexts({})
    setAppliedCount(null)
    setExportStatus('ocioso')
  }

  function handleBaseChange(value: AdjustmentBase) {
    setBase(value)
    setBaseOverrideTexts({})
    setAppliedCount(null)
  }

  const recordsInTabela = useMemo(() => allRecords.filter((r) => r.city === tabela), [allRecords, tabela])

  // Categorias sem valor de base (original nem editado) vão pro topo — são
  // as que mais precisam de atenção, já que hoje não entram no cálculo.
  const rows = useMemo(() => {
    return recordsInTabela
      .map((record) => {
        const original = base === 'fidelidade' ? record.fidelityPercentage : record.limitPercentage
        const overrideText = baseOverrideTexts[record.categoryCode]
        const hasOverrideText = overrideText !== undefined && overrideText !== ''
        const overrideValue = hasOverrideText ? Number(overrideText) : null
        const effectiveBase = hasOverrideText && Number.isFinite(overrideValue) ? overrideValue : original
        return { record, original, overrideText, effectiveBase }
      })
      .sort((a, b) => {
        const missingRank = (x: number | null) => (x === null ? 0 : 1)
        const rankDiff = missingRank(a.effectiveBase) - missingRank(b.effectiveBase)
        if (rankDiff !== 0) return rankDiff
        return a.record.categoryDescription.localeCompare(b.record.categoryDescription, 'pt-BR')
      })
  }, [recordsInTabela, base, baseOverrideTexts])

  const parsedOverrides = useMemo(() => {
    const map: Record<number, number> = {}
    for (const [codeText, text] of Object.entries(baseOverrideTexts)) {
      if (text === '') continue
      const value = Number(text)
      if (Number.isFinite(value)) map[Number(codeText)] = value
    }
    return map
  }, [baseOverrideTexts])

  const gap = gapText === '' ? null : Number(gapText)
  const hasValidGap = gap !== null && Number.isFinite(gap)

  const preview = useMemo(() => {
    if (tabela === '' || !hasValidGap || gap === null) return null
    return computeBulkAdjustment(allRecords, tabela, base, gap, parsedOverrides)
  }, [allRecords, tabela, base, gap, hasValidGap, parsedOverrides])

  // Cada categoria alterada vira um evento no histórico; o lote só é aplicado se couber inteiro.
  const fitsInHistory = preview === null || preview.entries.length <= historyCapacity.remaining
  const canApply =
    authorName !== '' &&
    tabela !== '' &&
    hasValidGap &&
    preview !== null &&
    preview.entries.length > 0 &&
    fitsInHistory

  function handleApply() {
    if (!preview) return
    applyBulkAdjustments(tabela, preview.entries, authorName)
    setAppliedCount(preview.entries.length)
  }

  async function handleExport() {
    if (tabela === '') return
    setExportStatus('exportando')
    try {
      await exportTabelaToExcel(tabela, allRecords, adjustments)
      setExportStatus('ocioso')
    } catch {
      setExportStatus('erro')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-slate-500">
        Define um GAP e aplica pra todas as categorias de uma tabela de uma vez — em vez de ajustar categoria por
        categoria na Tabela detalhada.
      </p>

      {authorName === '' && <AuthorRequiredNotice />}
      <HistoryCapacityNotice capacity={historyCapacity} />

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-slate-500">
            Tabela
            <select
              value={tabela}
              onChange={(event) => handleTabelaChange(event.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
            >
              <option value="" disabled>
                Selecionar...
              </option>
              {tabelaOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-500">
            Base
            <select
              value={base}
              onChange={(event) => handleBaseChange(event.target.value as AdjustmentBase)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
            >
              <option value="fidelidade">Fidelidade</option>
              <option value="limite">Limite</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-500">
            GAP desejado (p.p.)
            <input
              type="number"
              step="0.1"
              value={gapText}
              onChange={(event) => {
                setGapText(event.target.value)
                setAppliedCount(null)
              }}
              placeholder="ex.: 5"
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
            />
          </label>
        </div>

        {tabela !== '' && hasValidGap && preview && (
          <p className="mt-4 text-sm text-slate-600">
            Vai gravar <span className="font-medium">{BASE_LABEL[base]}</span> (do jeito que estiver abaixo — original
            ou editada) e recalcular <span className="font-medium">{BASE_LABEL[otherBase(base)]}</span> em{' '}
            <span className="font-medium">{preview.entries.length} categoria(s)</span> de {tabelaDisplayLabel(tabela)}
            {preview.skippedCount > 0 && (
              <>
                {' '}
                <span className="text-amber-700">
                  ({preview.skippedCount} categoria(s) ainda sem {BASE_LABEL[base].toLowerCase()} — preencha na tabela
                  abaixo pra incluir)
                </span>
              </>
            )}
            . Isso substitui qualquer ajuste manual que já existisse nessas categorias.
          </p>
        )}

        {preview !== null && !fitsInHistory && historyCapacity.status !== 'cheio' && (
          <p className="mt-4 flex gap-2 text-sm text-red-700">
            <span aria-hidden="true">⚠</span>
            <span>
              Este ajuste altera {formatCount(preview.entries.length)} categoria(s), mas o histórico de ajustes só tem
              espaço para {formatCount(historyCapacity.remaining)} evento(s). Exporte e esvazie o histórico para
              aplicar.
            </span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleApply}
            disabled={!canApply}
            className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40"
          >
            Aplicar a todas as categorias
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={tabela === '' || exportStatus === 'exportando'}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            title="Exporta a tabela completa (todas as categorias) com os ajustes atuais já aplicados"
          >
            {exportStatus === 'exportando' ? 'Gerando...' : 'Exportar Excel'}
          </button>

          {exportStatus === 'erro' && (
            <span className="text-xs text-red-600">Não foi possível gerar o arquivo. Tente de novo.</span>
          )}
          {appliedCount !== null && (
            <span className="text-sm text-emerald-700">✓ {appliedCount} categoria(s) ajustada(s), registradas em nome de {authorName}.</span>
          )}
        </div>
      </div>

      {tabela !== '' && rows.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-800">Categorias de {tabelaDisplayLabel(tabela)}</h3>
          <p className="mt-1 text-xs text-slate-500">
            Categorias sem {BASE_LABEL[base].toLowerCase()} aparecem primeiro. Edite o valor de {BASE_LABEL[base]} de
            qualquer categoria — o ajuste em massa usa o que estiver aqui (editado ou original), não o que estava
            salvo de antes.
          </p>

          <div className="mt-3 max-h-[480px] overflow-auto rounded-md border border-slate-100">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="px-3 py-2 font-medium text-slate-600">Código</th>
                  <th className="px-3 py-2 font-medium text-slate-600">Categoria</th>
                  <th className="border-l border-slate-200 px-3 py-2 text-right font-medium text-slate-600">
                    {BASE_LABEL[base]}
                  </th>
                  <th className="border-l border-slate-200 px-3 py-2 text-right font-medium text-slate-600">
                    {BASE_LABEL[otherBase(base)]} antes
                  </th>
                  <th className="px-3 py-2 text-right font-medium text-slate-600">
                    {BASE_LABEL[otherBase(base)]} depois
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ record, original, overrideText, effectiveBase }) => {
                  const otherOriginal = base === 'fidelidade' ? record.limitPercentage : record.fidelityPercentage
                  const otherComputed = hasValidGap && gap !== null && effectiveBase !== null
                    ? base === 'fidelidade'
                      ? effectiveBase + gap
                      : effectiveBase - gap
                    : null
                  const isMissing = original === null

                  return (
                    <tr key={record.categoryCode} className={isMissing ? 'bg-amber-50' : undefined}>
                      <td className="px-3 py-1.5 text-slate-500">{record.categoryCode}</td>
                      <td className="px-3 py-1.5 text-slate-700">{record.categoryDescription}</td>
                      <td className="border-l border-slate-100 px-2 py-1">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.1"
                            value={overrideText ?? original ?? ''}
                            placeholder={isMissing ? 'sem valor — preencha' : formatPercentage(original)}
                            onChange={(event) =>
                              setBaseOverrideTexts((current) => ({
                                ...current,
                                [record.categoryCode]: event.target.value,
                              }))
                            }
                            className={`w-24 rounded-md border px-2 py-1 text-right text-sm ${
                              isMissing ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-300 text-slate-700'
                            }`}
                          />
                          <TrendIndicator before={original} after={effectiveBase} />
                        </div>
                      </td>
                      <td className="border-l border-slate-100 px-3 py-1.5 text-right text-slate-500">
                        {formatPercentage(otherOriginal)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-medium text-slate-800">
                            {otherComputed !== null ? formatPercentage(otherComputed) : '—'}
                          </span>
                          <TrendIndicator before={otherOriginal} after={otherComputed} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

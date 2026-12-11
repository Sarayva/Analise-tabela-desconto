import { useMemo, useState } from 'react'
import { ADJUSTMENT_ACTION_LABEL } from '../../domain/adjustmentHistory'
import { formatDateTime } from '../../domain/formatDateTime'
import { adjustmentKey } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { exportHistoryToExcel } from '../../export/exportHistoryToExcel'
import { useAdjustmentsStore, useHistoryCapacity } from '../../state/useAdjustmentsStore'
import { useAuthorName } from '../../state/useAuthorStore'
import { formatCount, formatPercentage } from '../dashboard/format'
import { HistoryCapacityNotice } from '../dashboard/HistoryCapacityNotice'
import { normalizeSearchText } from '../dashboard/normalizeSearchText'

const PAGE_SIZE = 50

interface AdjustmentHistoryScreenProps {
  /** Registros dos arquivos carregados na sessão, só para mostrar a descrição das categorias. Vazio se nada foi carregado. */
  records: DiscountRecord[]
}

function formatAdjustmentValue(value: number | null): string {
  return value === null ? 'original' : formatPercentage(value)
}

/**
 * Histórico de tudo o que foi alterado ou removido nos ajustes manuais:
 * quem, quando, em qual tabela/categoria, e os valores antes e depois. Fica
 * salvo neste navegador e tem um limite de eventos — perto do limite, deve
 * ser exportado e esvaziado, senão os ajustes são bloqueados.
 */
export function AdjustmentHistoryScreen({ records }: AdjustmentHistoryScreenProps) {
  const [searchText, setSearchText] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [exportStatus, setExportStatus] = useState<'ocioso' | 'exportando' | 'erro'>('ocioso')
  const [isConfirmingArchive, setIsConfirmingArchive] = useState(false)

  const history = useAdjustmentsStore((state) => state.history)
  const lastArchive = useAdjustmentsStore((state) => state.lastArchive)
  const archiveHistory = useAdjustmentsStore((state) => state.archiveHistory)
  const capacity = useHistoryCapacity()
  const authorName = useAuthorName()

  const categoryDescriptions = useMemo(
    () => new Map(records.map((record) => [adjustmentKey(record.city, record.categoryCode), record.categoryDescription])),
    [records],
  )

  const rows = useMemo(() => {
    const newestFirst = history
      .map((event) => ({
        event,
        description: categoryDescriptions.get(adjustmentKey(event.tabela, event.categoryCode)) ?? '',
      }))
      .reverse()

    const needle = normalizeSearchText(searchText.trim())
    if (needle === '') return newestFirst
    return newestFirst.filter(
      ({ event, description }) =>
        normalizeSearchText(event.by).includes(needle) ||
        normalizeSearchText(tabelaDisplayLabel(event.tabela)).includes(needle) ||
        normalizeSearchText(description).includes(needle) ||
        normalizeSearchText(ADJUSTMENT_ACTION_LABEL[event.action]).includes(needle) ||
        String(event.categoryCode).includes(needle),
    )
  }, [history, categoryDescriptions, searchText])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPageIndex = Math.min(pageIndex, pageCount - 1)
  const pageRows = rows.slice(currentPageIndex * PAGE_SIZE, currentPageIndex * PAGE_SIZE + PAGE_SIZE)

  const isEmpty = history.length === 0
  const isExporting = exportStatus === 'exportando'

  /** Só esvazia depois que a exportação terminou sem erro — o arquivo passa a ser a única cópia desses eventos. */
  async function handleExport(archiveAfterExport: boolean) {
    setIsConfirmingArchive(false)
    setExportStatus('exportando')
    try {
      await exportHistoryToExcel(history, categoryDescriptions)
      if (archiveAfterExport) archiveHistory(authorName)
      setExportStatus('ocioso')
    } catch {
      setExportStatus('erro')
    }
  }

  return (
    <div className="flex w-full flex-col gap-6 text-left">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Histórico de ajustes</h2>
        <p className="mt-1 text-sm text-slate-500">
          Toda alteração e remoção de ajuste manual: quem fez, quando, e os valores antes e depois. "original" = sem
          ajuste (vale o valor do arquivo). O histórico fica salvo só neste navegador e o autor é o nome informado em
          Configurações — não substitui um controle de acesso.
        </p>
      </div>

      <HistoryCapacityNotice capacity={capacity} showNavigation={false} />

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-700">
            <span className="font-semibold">{formatCount(capacity.count)}</span> de {formatCount(capacity.max)} eventos
          </span>

          <button
            type="button"
            onClick={() => handleExport(false)}
            disabled={isEmpty || isExporting}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {isExporting ? 'Gerando...' : 'Exportar histórico (Excel)'}
          </button>

          {isConfirmingArchive ? (
            <>
              <button
                type="button"
                onClick={() => handleExport(true)}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
              >
                Confirmar: exportar {formatCount(history.length)} evento(s) e esvaziar
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingArchive(false)}
                className="text-sm text-slate-600 hover:underline"
              >
                Cancelar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsConfirmingArchive(true)}
              disabled={isEmpty || isExporting || authorName === ''}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
            >
              Exportar e esvaziar histórico
            </button>
          )}
        </div>

        <p className="mt-2 text-xs text-slate-500">
          "Exportar e esvaziar" gera o Excel e depois remove os eventos deste navegador, liberando espaço — guarde o
          arquivo, ele passa a ser a única cópia. Os ajustes em vigor não são alterados.
          {authorName === '' && ' Para esvaziar, informe seu nome em Configurações.'}
        </p>

        {exportStatus === 'erro' && (
          <p className="mt-2 text-sm text-red-700">
            Não foi possível gerar o arquivo. O histórico não foi esvaziado. Tente de novo.
          </p>
        )}

        {lastArchive && (
          <p className="mt-2 text-xs text-slate-600">
            Histórico anterior exportado e esvaziado por {lastArchive.by} em {formatDateTime(lastArchive.at)} (
            {formatCount(lastArchive.eventCount)} evento(s)) — consulte o arquivo exportado.
          </p>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value)
              setPageIndex(0)
            }}
            placeholder="Buscar por autor, tabela, categoria, código ou ação..."
            aria-label="Buscar no histórico"
            className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
          />
          <span className="text-xs text-slate-500">{formatCount(rows.length)} evento(s) encontrado(s)</span>
        </div>

        <div className="mt-3 overflow-x-auto rounded-md border border-slate-100">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 font-medium text-slate-600">Data/hora</th>
                <th className="px-3 py-2 font-medium text-slate-600">Autor</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium text-slate-600">Ação</th>
                <th className="px-3 py-2 font-medium text-slate-600">Tabela</th>
                <th className="px-3 py-2 font-medium text-slate-600">Código</th>
                <th className="px-3 py-2 font-medium text-slate-600">Categoria</th>
                <th className="whitespace-nowrap border-l border-slate-200 px-3 py-2 font-medium text-slate-600">
                  Ajuste Fidelidade
                </th>
                <th className="whitespace-nowrap px-3 py-2 font-medium text-slate-600">Ajuste Limite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-sm text-slate-500">
                    {isEmpty
                      ? 'Nenhum ajuste registrado ainda.'
                      : `Nenhum evento encontrado para a busca "${searchText}".`}
                  </td>
                </tr>
              ) : (
                pageRows.map(({ event, description }, index) => (
                  <tr key={`${event.at}-${event.tabela}-${event.categoryCode}-${index}`}>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">{formatDateTime(event.at)}</td>
                    <td className="px-3 py-2 text-slate-700">{event.by}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                      {ADJUSTMENT_ACTION_LABEL[event.action]}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">{tabelaDisplayLabel(event.tabela)}</td>
                    <td className="px-3 py-2 text-slate-500">{event.categoryCode}</td>
                    <td className="px-3 py-2 text-slate-700">{description === '' ? '—' : description}</td>
                    <td className="whitespace-nowrap border-l border-slate-100 px-3 py-2 text-slate-700">
                      <ValueChange before={event.before.fidelity} after={event.after.fidelity} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                      <ValueChange before={event.before.limit} after={event.after.limit} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex items-center justify-end gap-3 text-xs text-slate-500">
          <span>
            Página {currentPageIndex + 1} de {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPageIndex(currentPageIndex - 1)}
            disabled={currentPageIndex === 0}
            className="rounded-md border border-slate-300 px-2 py-1 disabled:opacity-40"
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setPageIndex(currentPageIndex + 1)}
            disabled={currentPageIndex >= pageCount - 1}
            className="rounded-md border border-slate-300 px-2 py-1 disabled:opacity-40"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  )
}

function ValueChange({ before, after }: { before: number | null; after: number | null }) {
  if (before === after) return <span className="text-slate-400">sem mudança</span>
  return (
    <>
      {formatAdjustmentValue(before)} <span aria-label="para">→</span>{' '}
      <span className="font-medium">{formatAdjustmentValue(after)}</span>
    </>
  )
}

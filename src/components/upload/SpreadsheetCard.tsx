import { SOURCE_FILE_LABEL } from '../../config/fileFormat'
import type { SourceFile } from '../../domain/types'
import { type UploadSlotStatus, useUploadStore } from '../../state/useUploadStore'
import { formatCount, formatDateTime } from '../dashboard/format'
import { FileDropZone } from './FileDropZone'

const SOURCE_DESCRIPTION: Record<SourceFile, string> = {
  fidelidade: 'O desconto que a loja já pratica.',
  limite: 'O desconto máximo que a loja pode dar.',
}

const STATUS_LABEL: Record<UploadSlotStatus, { text: string; className: string }> = {
  vazio: { text: 'Falta enviar', className: 'text-muted' },
  lendo: { text: 'Lendo...', className: 'text-muted' },
  pronto: { text: '✓ Carregada', className: 'text-ok' },
  erro: { text: '⚠ Não foi possível ler', className: 'text-danger' },
}

/** Envio de uma das duas planilhas da análise. O que foi lido dela fica em Corrigir → Conferência. */
export function SpreadsheetCard({ source }: { source: SourceFile }) {
  const slot = useUploadStore((state) => state[source])
  const loadFile = useUploadStore((state) => state.loadFile)
  const status = STATUS_LABEL[slot.status]

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-surface p-5">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="text-lg font-semibold tracking-tight text-ink">{SOURCE_FILE_LABEL[source]}</h3>
          <p role="status" className={`text-sm font-medium ${status.className}`}>
            {status.text}
          </p>
        </div>
        <p className="mt-0.5 text-sm text-muted">{SOURCE_DESCRIPTION[source]}</p>
      </div>

      {slot.fileNames.length > 0 && (
        <div className="text-sm">
          <p className="break-words font-medium text-ink-2">{slot.fileNames.join(', ')}</p>
          {slot.uploadedAt && <p className="text-xs text-muted">Enviado em {formatDateTime(slot.uploadedAt)}</p>}
        </div>
      )}

      {slot.status === 'erro' && slot.error && (
        <p role="alert" className="rounded-md border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {slot.error.message}
        </p>
      )}

      {slot.result && slot.result.skippedRowCount > 0 && (
        <p className="text-sm text-warn">
          {slot.result.skippedRowCount === 1
            ? 'Uma linha ficou fora da análise'
            : `${formatCount(slot.result.skippedRowCount)} linhas ficaram fora da análise`}{' '}
          por falta de código, categoria ou percentual.
        </p>
      )}

      <FileDropZone
        label={SOURCE_FILE_LABEL[source]}
        hasFile={slot.status === 'pronto'}
        multiple
        onFilesSelected={(files) => loadFile(source, files)}
      />
    </section>
  )
}

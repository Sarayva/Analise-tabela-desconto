import { useState } from 'react'
import { STORE_DIRECTORY_STALE_AFTER_DAYS } from '../../config/storeDirectory'
import { assessStoreDirectoryAge } from '../../domain/assessStoreDirectoryAge'
import { useStoreDirectoryStore } from '../../state/useStoreDirectoryStore'
import { formatCount, formatDateTime } from '../dashboard/format'
import { FileDropZone } from './FileDropZone'

/**
 * Envio da lista de lojas (código, nome, cidade), a referência para validar em
 * que tabela cada loja está. Fica salva no navegador e só muda com um novo
 * arquivo, que substitui a lista inteira em vez de mesclar com a anterior.
 */
export function StoreListCard() {
  const { status, fileName, entries, uploadedAt, error, loadFile } = useStoreDirectoryStore()
  const hasList = entries.length > 0

  // Fixado na montagem da tela: a idade é contada em dias, não precisa acompanhar o relógio.
  const [now] = useState(() => new Date())
  const age = assessStoreDirectoryAge(uploadedAt, now, STORE_DIRECTORY_STALE_AFTER_DAYS)

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-surface p-5">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="text-lg font-semibold tracking-tight text-ink">Lista de lojas</h3>
          <p role="status" className={`text-sm font-medium ${hasList ? 'text-ok' : 'text-muted'}`}>
            {status === 'lendo' ? 'Lendo...' : hasList ? '✓ Carregada' : 'Falta enviar'}
          </p>
        </div>
        <p className="mt-0.5 text-sm text-muted">
          {hasList ? 'Envie de novo só se uma loja mudar.' : 'A cidade de cada loja.'}
        </p>
      </div>

      {hasList && (
        <div className="text-sm">
          <p className="font-medium break-words text-ink-2">
            {status === 'pronto' && fileName ? `${fileName}, ` : ''}
            {entries.length === 1 ? '1 loja' : `${formatCount(entries.length)} lojas`}
          </p>
          <p className="text-xs text-muted">
            {uploadedAt && age
              ? `Enviada em ${formatDateTime(uploadedAt)} (${formatAge(age.daysSinceUpload)})`
              : 'Data de envio não registrada'}
          </p>
        </div>
      )}

      {hasList && age?.isStale && (
        <p className="text-sm text-warn">
          <span aria-hidden="true">⚠ </span>A lista pode estar desatualizada.
        </p>
      )}

      {status === 'erro' && error && (
        <p role="alert" className="rounded-md border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {error.message}
          {hasList && ' A lista anterior foi mantida.'}
        </p>
      )}

      <FileDropZone
        label="Lista de lojas"
        hasFile={hasList}
        acceptedExtensions={['.txt']}
        onFilesSelected={(files) => loadFile(files[0])}
      />

      <details>
        <summary className="cursor-pointer text-sm font-medium text-ink">Como o arquivo deve ser</summary>
        <p className="mt-2 text-sm text-ink-2">Um .txt com uma loja por linha, em um destes formatos:</p>
        <FormatExample title="Cidade em cada linha" lines={['055 - LOANDA - Loanda']} />
        <FormatExample title="Lojas abaixo da cidade" lines={['Maringá', '002 - CERRO AZUL']} />
      </details>
    </section>
  )
}

function FormatExample({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="mt-3">
      <p className="text-xs text-muted">{title}</p>
      <pre className="mt-1 overflow-x-auto rounded-md bg-subtle px-3 py-2 text-xs text-ink-2">{lines.join('\n')}</pre>
    </div>
  )
}

function formatAge(daysSinceUpload: number): string {
  if (daysSinceUpload === 0) return 'hoje'
  return daysSinceUpload === 1 ? 'há 1 dia' : `há ${daysSinceUpload} dias`
}

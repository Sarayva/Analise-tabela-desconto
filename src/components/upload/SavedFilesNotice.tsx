import { useState } from 'react'
import { useUploadStore, type UploadSlot } from '../../state/useUploadStore'

/** Explica se as planilhas em uso ficam guardadas neste navegador e permite apagá-las. */
export function SavedFilesNotice() {
  const fidelidade = useUploadStore((state) => state.fidelidade)
  const limite = useUploadStore((state) => state.limite)
  const restoreFailed = useUploadStore((state) => state.restoreFailed)
  const clearFiles = useUploadStore((state) => state.clearFiles)
  const [clearFailed, setClearFailed] = useState(false)

  const loadedSlots = [fidelidade, limite].filter((slot) => slot.status === 'pronto')

  async function handleClear() {
    const confirmed = window.confirm(
      'Apagar as planilhas de Fidelidade e Limite deste navegador?\n\nA lista de lojas e os ajustes de desconto continuam salvos.',
    )
    if (!confirmed) return
    setClearFailed(false)
    try {
      await clearFiles()
    } catch {
      setClearFailed(true)
    }
  }

  if (loadedSlots.length === 0) {
    return restoreFailed ? (
      <p className="rounded-md border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
        Não foi possível abrir as planilhas salvas neste navegador. Envie os arquivos novamente.
      </p>
    ) : null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm text-ink-2">
        <p>{describeSaving(loadedSlots)}</p>
        {clearFailed && (
          <p className="mt-1 text-danger">Não foi possível apagar as planilhas deste navegador. Tente novamente.</p>
        )}
      </div>
      <button
        type="button"
        onClick={handleClear}
        className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
      >
        Limpar planilhas
      </button>
    </div>
  )
}

function describeSaving(slots: UploadSlot[]): string {
  return slots.every((slot) => slot.isSaved)
    ? 'As planilhas ficam salvas neste navegador. Para atualizar, envie as novas: elas substituem as anteriores.'
    : 'Este navegador não conseguiu salvar as planilhas. A análise funciona, mas será preciso enviá-las de novo na próxima vez.'
}

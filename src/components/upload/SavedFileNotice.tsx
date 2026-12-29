import { useState } from 'react'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'

/** Explica se a planilha em uso fica guardada neste navegador e permite apagá-la. */
export function SavedFileNotice() {
  const planilha = usePlanilhaStore((state) => state.planilha)
  const restoreFailed = usePlanilhaStore((state) => state.restoreFailed)
  const clearFile = usePlanilhaStore((state) => state.clearFile)
  const [clearFailed, setClearFailed] = useState(false)

  async function handleClear() {
    const confirmed = window.confirm(
      'Apagar a planilha deste navegador?\n\nOs ajustes de desconto continuam salvos.',
    )
    if (!confirmed) return
    setClearFailed(false)
    try {
      await clearFile()
    } catch {
      setClearFailed(true)
    }
  }

  if (!planilha) {
    return restoreFailed ? (
      <p className="rounded-md border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
        Não foi possível abrir a planilha salva neste navegador. Envie o arquivo novamente.
      </p>
    ) : null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm text-ink-2">
        <p>
          {planilha.isSaved
            ? 'A planilha fica salva neste navegador. Para atualizar, envie a nova: ela substitui a anterior.'
            : 'Este navegador não conseguiu salvar a planilha. A análise funciona, mas será preciso enviá-la de novo na próxima vez.'}
        </p>
        {clearFailed && (
          <p className="mt-1 text-danger">Não foi possível apagar a planilha deste navegador. Tente novamente.</p>
        )}
      </div>
      <button
        type="button"
        onClick={handleClear}
        className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
      >
        Limpar planilha
      </button>
    </div>
  )
}

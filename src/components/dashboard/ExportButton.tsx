import { useState } from 'react'
import { ExportDialog } from './ExportDialog'

/** Exportação do painel: o mesmo botão em Resumo, Comparar e Corrigir. */
export function ExportButton() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-md bg-accent-solid px-4 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-solid-hover"
      >
        Exportar
      </button>
      {isOpen && <ExportDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}

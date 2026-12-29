import { useRef, useState } from 'react'
import { PLANILHA_EXTENSIONS } from '../../config/fileFormat'

interface FileDropZoneProps {
  /** O que está sendo enviado, para leitores de tela (ex.: "Planilha de descontos"). */
  label: string
  /** Já há um arquivo em uso: a área encolhe e passa a oferecer a troca. */
  hasFile: boolean
  onFileSelected: (file: File) => void
}

/** Área de envio: arrastar o arquivo ou clicar para escolher. */
export function FileDropZone({ label, hasFile, onFileSelected }: FileDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDraggingOver, setIsDraggingOver] = useState(false)

  const title = hasFile ? 'Arraste ou clique para substituir' : 'Arraste o arquivo aqui ou clique para escolher'
  const formats = PLANILHA_EXTENSIONS.join(', ')

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (file) onFileSelected(file)
  }

  return (
    <>
      <button
        type="button"
        aria-label={`${label}: ${title}. Formato: ${formats}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDraggingOver(true)
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsDraggingOver(false)
          handleFiles(event.dataTransfer.files)
        }}
        className={`flex w-full flex-col items-center gap-0.5 rounded-lg border-2 border-dashed px-4 text-center transition-colors ${
          hasFile ? 'py-3' : 'py-8'
        } ${isDraggingOver ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface hover:border-accent hover:bg-subtle'}`}
      >
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-xs text-muted">{formats}</span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={PLANILHA_EXTENSIONS.join(',')}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          handleFiles(event.target.files)
          // Sem limpar, o navegador não avisa quando o mesmo arquivo é escolhido de novo depois de corrigido.
          event.target.value = ''
        }}
      />
    </>
  )
}

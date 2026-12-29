import { useRef, useState } from 'react'
import { ACCEPTED_EXTENSIONS } from '../../config/fileFormat'

interface FileDropZoneProps {
  /** O que está sendo enviado, para leitores de tela (ex.: "Desconto Fidelidade"). */
  label: string
  /** Já há um arquivo em uso: a área encolhe e passa a oferecer a troca. */
  hasFile: boolean
  onFilesSelected: (files: File[]) => void
  /** Permite selecionar mais de um arquivo de uma vez (ex.: lojas de fora + Maringá). */
  multiple?: boolean
  /** Extensões aceitas — por padrão, os formatos de planilha (.xlsx/.xls/.csv). */
  acceptedExtensions?: readonly string[]
}

/** Área de envio: arrastar arquivos ou clicar para escolher. */
export function FileDropZone({
  label,
  hasFile,
  onFilesSelected,
  multiple = false,
  acceptedExtensions = ACCEPTED_EXTENSIONS,
}: FileDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDraggingOver, setIsDraggingOver] = useState(false)

  const title = hasFile
    ? 'Arraste ou clique para substituir'
    : multiple
      ? 'Arraste os arquivos aqui ou clique para escolher'
      : 'Arraste o arquivo aqui ou clique para escolher'
  const formats = `${acceptedExtensions.join(', ')}${multiple ? '. Se for mais de um (ex.: lojas de fora e Maringá), envie todos juntos' : ''}`

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    onFilesSelected(Array.from(files))
  }

  return (
    <>
      <button
        type="button"
        aria-label={`${label}: ${title}. Formatos: ${formats}`}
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
        multiple={multiple}
        accept={acceptedExtensions.join(',')}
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

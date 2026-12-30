import { type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatCount } from './format'
import { normalizeSearchText } from './normalizeSearchText'
import type { ColumnOption } from './recordColumnFilters'

const POPOVER_WIDTH = 288
const POPOVER_HEIGHT = 380
const SCREEN_MARGIN = 8

interface ColumnFilterProps {
  /** Nome da coluna, para o leitor de tela. */
  label: string
  /** Chamada só ao abrir: listar os valores percorre todos os registros. */
  getOptions: () => ColumnOption[]
  /** Valores escolhidos, ou `undefined` sem filtro. */
  selected: ReadonlySet<string> | undefined
  onChange: (selected: ReadonlySet<string> | undefined) => void
}

/** Funil no título da coluna, que abre a lista de valores para marcar, como no Excel. */
export function ColumnFilter({ label, getOptions, selected, onChange }: ColumnFilterProps) {
  const popoverId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const isActive = selected !== undefined

  // A lista fica presa à tela, e não ao título: rolando a página, ela ficaria solta.
  useEffect(() => {
    if (!isOpen) return
    const closeOnScroll = (event: Event) => {
      if (!popoverRef.current?.contains(event.target as Node)) popoverRef.current?.hidePopover()
    }
    document.addEventListener('scroll', closeOnScroll, true)
    return () => document.removeEventListener('scroll', closeOnScroll, true)
  }, [isOpen])

  function placeNearButton() {
    const button = buttonRef.current?.getBoundingClientRect()
    const popover = popoverRef.current
    if (!button || !popover) return
    const spaceBelow = window.innerHeight - button.bottom - SCREEN_MARGIN
    const opensAbove = spaceBelow < POPOVER_HEIGHT && button.top > spaceBelow
    const left = Math.min(button.left, window.innerWidth - POPOVER_WIDTH - SCREEN_MARGIN)
    popover.style.left = `${Math.max(SCREEN_MARGIN, left)}px`
    popover.style.top = opensAbove ? 'auto' : `${button.bottom + 4}px`
    popover.style.bottom = opensAbove ? `${window.innerHeight - button.top + 4}px` : 'auto'
    popover.style.maxHeight = `${Math.min(POPOVER_HEIGHT, (opensAbove ? button.top : spaceBelow) - SCREEN_MARGIN)}px`
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={popoverId}
        aria-label={isActive ? `Filtrar ${label} (filtro ativo)` : `Filtrar ${label}`}
        title={isActive ? 'Filtro ativo' : 'Filtrar'}
        className={`shrink-0 rounded p-0.5 ${isActive ? 'bg-accent-solid text-on-accent' : 'text-muted hover:text-ink'}`}
      >
        <svg
          viewBox="0 0 16 16"
          fill={isActive ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          aria-hidden="true"
          className="size-3"
        >
          <path d="M2 3h12L9.5 8.5V13l-3-1.5v-3z" />
        </svg>
      </button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        role="dialog"
        aria-label={`Filtrar ${label}`}
        style={{ width: POPOVER_WIDTH }}
        onBeforeToggle={(event) => event.newState === 'open' && placeNearButton()}
        onToggle={(event) => setIsOpen(event.newState === 'open')}
        className="fixed inset-auto m-0 flex-col rounded-lg border border-line-strong bg-surface text-left text-sm font-normal text-ink-2 shadow-lg open:flex"
      >
        {isOpen && (
          <ColumnFilterForm
            options={getOptions()}
            selected={selected}
            onChange={(next) => {
              popoverRef.current?.hidePopover()
              onChange(next)
            }}
          />
        )}
      </div>
    </>
  )
}

interface ColumnFilterFormProps {
  options: ColumnOption[]
  selected: ReadonlySet<string> | undefined
  onChange: (selected: ReadonlySet<string> | undefined) => void
}

function ColumnFilterForm({ options: currentOptions, selected, onChange }: ColumnFilterFormProps) {
  const [options] = useState(currentOptions)
  const [searchText, setSearchText] = useState('')
  const [checked, setChecked] = useState<ReadonlySet<string>>(
    () => new Set(options.map(({ label }) => label).filter((label) => selected?.has(label) ?? true)),
  )
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => searchRef.current?.focus(), [])

  const visibleOptions = useMemo(() => {
    const needle = normalizeSearchText(searchText.trim())
    return options.filter(({ label }) => normalizeSearchText(label).includes(needle))
  }, [options, searchText])
  // Como no Excel, com uma busca digitada só o que ela encontrou entra no filtro.
  const chosen = visibleOptions.filter(({ label }) => checked.has(label))
  const isEverythingChosen = chosen.length === visibleOptions.length

  function toggle(labels: string[], isChecked: boolean) {
    const next = new Set(checked)
    for (const label of labels) {
      if (isChecked) next.add(label)
      else next.delete(label)
    }
    setChecked(next)
  }

  function handleSearch(text: string) {
    // Procurar um valor que o filtro atual esconde é querer vê-lo.
    if (searchText === '' && text !== '') setChecked(new Set(options.map(({ label }) => label)))
    setSearchText(text)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (chosen.length === 0) return
    onChange(chosen.length === options.length ? undefined : new Set(chosen.map(({ label }) => label)))
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
      <div className="p-3 pb-2">
        <input
          ref={searchRef}
          type="search"
          value={searchText}
          onChange={(event) => handleSearch(event.target.value)}
          aria-label="Buscar valor"
          placeholder="Buscar..."
          className="w-full rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-sm text-ink"
        />
      </div>

      {visibleOptions.length === 0 ? (
        <p className="px-3 py-4 text-center text-muted">Nenhum valor encontrado.</p>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto border-y border-line py-1">
          <label className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 font-medium hover:bg-subtle">
            <input
              type="checkbox"
              checked={isEverythingChosen}
              ref={(checkbox) => {
                if (checkbox) checkbox.indeterminate = chosen.length > 0 && !isEverythingChosen
              }}
              onChange={() => toggle(visibleOptions.map(({ label }) => label), !isEverythingChosen)}
              className="accent-accent-solid"
            />
            {searchText.trim() === '' ? 'Selecionar tudo' : 'Selecionar tudo o que foi encontrado'}
          </label>
          {visibleOptions.map(({ label, count }) => (
            <label key={label} className="flex cursor-pointer items-start gap-2.5 px-3 py-1.5 hover:bg-subtle">
              <input
                type="checkbox"
                checked={checked.has(label)}
                onChange={(event) => toggle([label], event.target.checked)}
                className="mt-1 accent-accent-solid"
              />
              <span className="min-w-0 flex-1 wrap-break-word text-ink">{label}</span>
              <span className="text-xs leading-5 text-muted tabular-nums">{formatCount(count)}</span>
            </label>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 p-3">
        <button
          type="button"
          onClick={() => onChange(undefined)}
          disabled={selected === undefined}
          className="link disabled:no-underline disabled:opacity-40"
        >
          Limpar filtro
        </button>
        <button
          type="submit"
          disabled={chosen.length === 0}
          className="rounded-md bg-accent-solid px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-solid-hover disabled:opacity-40"
        >
          Aplicar
        </button>
      </div>
    </form>
  )
}

import { type FormEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { IncompleteCategory } from '../../domain/analyzeMissingCategories'
import {
  findMissingSides,
  listTabelasMissingSame,
  listTabelasToFill,
  type MissingTarget,
} from '../../domain/missingTargets'
import { findMostCommonValue, listPracticedValues, type PracticedValue } from '../../domain/practicedValues'
import { adjustmentKey } from '../../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord } from '../../domain/types'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { formatPercentage, formatPoints } from './format'
import { withoutStepping } from './withoutStepping'

interface MissingCategoryPanelProps {
  category: IncompleteCategory
  tabela: string
  records: DiscountRecord[]
  /** A lista está mostrando uma tabela só, então ela já está decidida. */
  isTabelaFixed: boolean
  /** O que vem depois de salvar as tabelas informadas, ou `null` se não sobra nada. */
  getNextTarget: (filledTabelas: string[]) => MissingTarget | null
  onSelectTarget: (target: MissingTarget) => void
  onSave: (changes: Record<string, Adjustment>, filledTabelas: string[], next: MissingTarget | null) => void
  onClose: () => void
  /** Confirmação do que foi salvo por último. */
  children: ReactNode
}

/** Painel lateral para preencher uma categoria que falta numa tabela, com o que as outras praticam ao lado. */
export function MissingCategoryPanel({
  category,
  tabela,
  records,
  isTabelaFixed,
  getNextTarget,
  onSelectTarget,
  onSave,
  onClose,
  children,
}: MissingCategoryPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const tabelasToFill = listTabelasToFill(category)

  // Antes do efeito que põe o foco no campo: num diálogo ainda fechado, ele se perderia.
  useLayoutEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="missing-category-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg overflow-y-auto border-l border-line bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/25"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted tabular-nums">Categoria {category.code}</p>
          <h3 id="missing-category-title" className="text-xl font-semibold tracking-tight text-ink">
            {category.description}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Fechar"
          className="-mt-1 -mr-2 rounded-md px-2.5 py-1 text-xl leading-none text-ink-2 hover:bg-subtle"
        >
          ×
        </button>
      </div>

      {isTabelaFixed || tabelasToFill.length === 1 ? (
        <p className="mt-1 text-base text-ink-2">{tabelaDisplayLabel(tabela)}</p>
      ) : (
        <label className="mt-4 flex flex-col gap-1 text-xs text-muted">
          Tabela a corrigir
          <select
            value={tabela}
            onChange={(event) => onSelectTarget({ categoryCode: category.code, tabela: event.target.value })}
            className="rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink-2"
          >
            {tabelasToFill.map((option) => (
              <option key={option} value={option}>
                {tabelaDisplayLabel(option)}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* A key começa um formulário vazio a cada categoria ou tabela. */}
      <MissingValuesForm
        key={adjustmentKey(tabela, category.code)}
        category={category}
        tabela={tabela}
        records={records}
        getNextTarget={getNextTarget}
        onSave={(changes, filledTabelas, next) => {
          onSave(changes, filledTabelas, next)
          // Fechar pelo próprio diálogo devolve o foco para a lista.
          if (next === null) dialogRef.current?.close()
        }}
      >
        {children}
      </MissingValuesForm>
    </dialog>
  )
}

type MissingValuesFormProps = Pick<
  MissingCategoryPanelProps,
  'category' | 'tabela' | 'records' | 'getNextTarget' | 'onSave' | 'children'
>

function MissingValuesForm({ category, tabela, records, getNextTarget, onSave, children }: MissingValuesFormProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const [fidelityText, setFidelityText] = useState('')
  const [limitText, setLimitText] = useState('')
  const [otherTabelas, setOtherTabelas] = useState<string[]>([])
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    formRef.current?.querySelector('input')?.focus()
  }, [])

  const missing = findMissingSides(category, tabela)
  const practicedValues = listPracticedValues(records, adjustments, category.code)
  const tabelasMissingSame = listTabelasMissingSame(category, tabela)
  const filledTabelas = [tabela, ...otherTabelas]
  const next = getNextTarget(filledTabelas)

  /** Os dois lados como vão ficar: o digitado onde falta e o que a tabela já tem no outro. */
  function resolveValues(target: string) {
    const existing = practicedValues.find((value) => value.tabela === target)
    return {
      fidelity: missing.fidelity ? parseValue(fidelityText) : (existing?.fidelity ?? null),
      limit: missing.limit ? parseValue(limitText) : (existing?.limit ?? null),
    }
  }

  const current = resolveValues(tabela)
  const gap = current.fidelity !== null && current.limit !== null ? current.limit - current.fidelity : null
  const inconsistentTabelas = filledTabelas.filter((target) => {
    const { fidelity, limit } = resolveValues(target)
    return fidelity !== null && limit !== null && limit < fidelity
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { submitter } = event.nativeEvent as SubmitEvent
    const goesToNext = submitter instanceof HTMLButtonElement && submitter.value === 'proxima'
    const changes = Object.fromEntries(
      filledTabelas.map((target) => {
        const key = adjustmentKey(target, category.code)
        const previous = adjustments[key]
        return [
          key,
          {
            fidelity: missing.fidelity ? parseValue(fidelityText) : (previous?.fidelity ?? null),
            limit: missing.limit ? parseValue(limitText) : (previous?.limit ?? null),
          },
        ]
      }),
    )
    onSave(changes, filledTabelas, goesToNext ? next : null)
  }

  function copyValues({ fidelity, limit }: { fidelity: number | null; limit: number | null }) {
    if (missing.fidelity && fidelity !== null) setFidelityText(String(fidelity))
    if (missing.limit && limit !== null) setLimitText(String(limit))
  }

  return (
    <>
      <form ref={formRef} onSubmit={handleSubmit} className="mt-5">
        <div className="grid grid-cols-3 items-end gap-4">
          <ValueField label="Fidelidade" existing={current.fidelity} isMissing={missing.fidelity} text={fidelityText} onChange={setFidelityText} />
          <ValueField label="Limite" existing={current.limit} isMissing={missing.limit} text={limitText} onChange={setLimitText} />
          <div>
            <p className="text-xs text-muted">GAP</p>
            <p className={`py-2 text-base tabular-nums ${gap !== null && gap < 0 ? 'font-semibold text-danger' : 'text-ink'}`}>
              {formatPoints(gap)}
            </p>
          </div>
        </div>

        <div role="status">
          {inconsistentTabelas.length > 0 && (
            <p className="mt-3 rounded-md border border-warn-line bg-warn-soft px-3 py-2 text-sm text-ink">
              <span aria-hidden="true">⚠ </span>A Fidelidade passa do Limite em{' '}
              {inconsistentTabelas.map(tabelaDisplayLabel).join(', ')}. Se salvar assim, vira uma inconsistência.
            </p>
          )}
        </div>

        {tabelasMissingSame.length > 0 && (
          <OtherTabelas options={tabelasMissingSame} selected={otherTabelas} onChange={setOtherTabelas} />
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {/* O primeiro botão é também o que a tecla Enter aciona. */}
          <button
            type="submit"
            className="rounded-md bg-accent-solid px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-solid-hover"
          >
            Salvar
          </button>
          {next !== null && (
            <button
              type="submit"
              value="proxima"
              className="rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink-2 hover:bg-subtle"
            >
              Salvar e ir para a próxima
            </button>
          )}
        </div>
      </form>

      {children}

      <PracticedValues
        values={practicedValues.filter((value) => value.tabela !== tabela)}
        canCopy={({ fidelity, limit }) => (missing.fidelity && fidelity !== null) || (missing.limit && limit !== null)}
        onCopy={copyValues}
      />
    </>
  )
}

function parseValue(text: string): number | null {
  return text === '' ? null : Number(text)
}

interface ValueFieldProps {
  label: string
  existing: number | null
  isMissing: boolean
  text: string
  onChange: (text: string) => void
}

/** Campo do lado que falta; o lado que já existe só aparece, porque se corrige na Tabela detalhada. */
function ValueField({ label, existing, isMissing, text, onChange }: ValueFieldProps) {
  if (!isMissing) {
    return (
      <div>
        <p className="text-xs text-muted">{label} (já existe)</p>
        <p className="py-2 text-base text-ink tabular-nums">{formatPercentage(existing)}</p>
      </div>
    )
  }
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label} (%)
      <input
        {...withoutStepping}
        type="number"
        required
        min={0}
        max={100}
        step="any"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink tabular-nums"
      />
    </label>
  )
}

interface OtherTabelasProps {
  options: string[]
  selected: string[]
  onChange: (tabelas: string[]) => void
}

function OtherTabelas({ options, selected, onChange }: OtherTabelasProps) {
  const allSelected = selected.length === options.length

  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-medium text-ink">Usar os mesmos valores também em</legend>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) =>
                onChange(event.target.checked ? [...selected, option] : selected.filter((tabela) => tabela !== option))
              }
              className="size-4 accent-accent"
            />
            {tabelaDisplayLabel(option)}
          </label>
        ))}
      </div>
      {options.length > 1 && (
        <button type="button" onClick={() => onChange(allSelected ? [] : options)} className="mt-2 text-sm link">
          {allSelected ? 'Desmarcar todas' : 'Marcar todas'}
        </button>
      )}
    </fieldset>
  )
}

interface CopyableValue {
  fidelity: number | null
  limit: number | null
}

interface PracticedValuesProps {
  values: PracticedValue[]
  canCopy: (value: CopyableValue) => boolean
  onCopy: (value: CopyableValue) => void
}

function PracticedValues({ values, canCopy, onCopy }: PracticedValuesProps) {
  const mostCommon = findMostCommonValue(values)

  return (
    <section className="mt-7 border-t border-line pt-5">
      <h4 className="text-base font-semibold text-ink">Praticado nas outras tabelas</h4>
      {values.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Nenhuma outra tabela tem esta categoria.</p>
      ) : (
        <table className="mt-2 w-full text-left text-sm">
          <thead className="border-b border-line text-xs text-ink-2">
            <tr>
              <th scope="col" className="py-2 pl-2 font-medium">Tabela</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Fidelidade</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Limite</th>
              <th scope="col" className="py-2 pr-2">
                <span className="sr-only">Copiar valores</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {mostCommon && (
              <PracticedRow
                label={`Mais comum (${mostCommon.tabelaCount} tabelas)`}
                value={mostCommon}
                isHighlighted
                canCopy={canCopy(mostCommon)}
                onCopy={onCopy}
              />
            )}
            {values.map((value) => (
              <PracticedRow
                key={value.tabela}
                label={tabelaDisplayLabel(value.tabela)}
                value={value}
                canCopy={canCopy(value)}
                onCopy={onCopy}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

interface PracticedRowProps {
  label: string
  value: CopyableValue
  isHighlighted?: boolean
  canCopy: boolean
  onCopy: (value: CopyableValue) => void
}

function PracticedRow({ label, value, isHighlighted = false, canCopy, onCopy }: PracticedRowProps) {
  return (
    <tr className={isHighlighted ? 'bg-subtle font-semibold text-ink' : 'text-ink-2'}>
      <th scope="row" className={`py-2 pl-2 ${isHighlighted ? 'font-semibold' : 'font-normal'}`}>{label}</th>
      <td className="px-2 py-2 text-right tabular-nums">{formatPercentage(value.fidelity)}</td>
      <td className="px-2 py-2 text-right tabular-nums">{formatPercentage(value.limit)}</td>
      <td className="py-2 pr-2 text-right">
        {canCopy && (
          <button type="button" onClick={() => onCopy(value)} aria-label={`Usar: ${label}`} className="font-medium link">
            Usar
          </button>
        )}
      </td>
    </tr>
  )
}

import { useMemo, useState } from 'react'
import { buildTabelaComparison, type ComparedCategory, type TabelaComparison } from '../../domain/buildTabelaComparison'
import { compareTabelas, isOutOfTownTabela, tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord, SourceFile } from '../../domain/types'
import { exportComparisonToExcel } from '../../export/exportComparisonToExcel'
import { useComparisonStore } from '../../state/useComparisonStore'
import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount, formatPercentage, formatPoints } from './format'
import { normalizeSearchText } from './normalizeSearchText'
import { SortableTableHeader } from './SortableTableHeader'
import { useSortableRows } from './useSortableRows'

const MIN_TABELAS = 2
/** Com mais que isso as colunas não cabem lado a lado; para ver todas existe a Matriz. */
const MAX_TABELAS = 4

const SIDES: { value: SourceFile; label: string }[] = [
  { value: 'fidelidade', label: 'Fidelidade' },
  { value: 'limite', label: 'Limite' },
]

const listFormat = new Intl.ListFormat('pt-BR')
const joinTabelas = (tabelas: string[]) => listFormat.format(tabelas.map(tabelaDisplayLabel))

interface TabelaComparisonSectionProps {
  /** Todos os registros, sem filtro: quem é comparado se escolhe aqui mesmo. */
  records: DiscountRecord[]
}

/** Coloca de 2 a 4 tabelas lado a lado: quem dá mais desconto na média e em cada categoria. */
export function TabelaComparisonSection({ records }: TabelaComparisonSectionProps) {
  const chosenTabelas = useComparisonStore((state) => state.tabelas)
  const side = useComparisonStore((state) => state.side)

  const allTabelas = useMemo(
    () => Array.from(new Set(records.map((record) => record.city))).sort(compareTabelas),
    [records],
  )
  // Uma planilha nova pode não ter mais uma tabela escolhida antes.
  const tabelas = useMemo(
    () => chosenTabelas.filter((tabela) => allTabelas.includes(tabela)),
    [chosenTabelas, allTabelas],
  )
  const comparison = useMemo(() => buildTabelaComparison(records, tabelas, side), [records, tabelas, side])

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-line bg-surface p-5">
        <h3 className="text-lg font-semibold tracking-tight text-ink">Comparar tabelas</h3>
        <p className="mt-1 text-sm text-muted">
          Escolha de {MIN_TABELAS} a {MAX_TABELAS} tabelas para ver quem dá mais desconto. Nas cidades de fora, a tabela é
          a própria cidade.
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <TabelaPicker allTabelas={allTabelas} tabelas={tabelas} />
          <SidePicker side={side} />
        </div>
      </section>

      {tabelas.length < MIN_TABELAS ? (
        <p className="rounded-lg border border-dashed border-line-strong px-5 py-10 text-center text-sm text-muted">
          {tabelas.length === 0
            ? 'Escolha duas tabelas para começar.'
            : `Escolha mais uma tabela para comparar com ${tabelaDisplayLabel(tabelas[0])}.`}
        </p>
      ) : (
        <>
          <ComparisonSummary comparison={comparison} side={side} />
          {comparison.categories.length > 0 && (
            // A key volta à ordem por diferença quando as colunas mudam.
            <ComparisonTable key={tabelas.join('|')} comparison={comparison} tabelas={tabelas} side={side} />
          )}
        </>
      )}
    </div>
  )
}

function TabelaPicker({ allTabelas, tabelas }: { allTabelas: string[]; tabelas: string[] }) {
  const addTabela = useComparisonStore((state) => state.addTabela)
  const removeTabela = useComparisonStore((state) => state.removeTabela)

  const available = allTabelas.filter((tabela) => !tabelas.includes(tabela))
  const groups = [
    { label: 'Tabelas de Maringá', options: available.filter((tabela) => !isOutOfTownTabela(tabela)) },
    { label: 'Cidades de fora', options: available.filter(isOutOfTownTabela) },
  ].filter(({ options }) => options.length > 0)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tabelas.map((tabela) => (
        <span key={tabela} className="flex items-center gap-1 rounded-full bg-subtle py-1 pr-1.5 pl-3.5 text-sm font-medium text-ink">
          {tabelaDisplayLabel(tabela)}
          <button
            type="button"
            onClick={() => removeTabela(tabela)}
            aria-label={`Tirar ${tabelaDisplayLabel(tabela)} da comparação`}
            className="rounded-full px-1.5 text-base leading-none text-ink-2 hover:bg-line hover:text-ink"
          >
            ×
          </button>
        </span>
      ))}
      {tabelas.length < MAX_TABELAS && groups.length > 0 && (
        <select
          value=""
          aria-label="Adicionar tabela à comparação"
          onChange={(event) => addTabela(event.target.value)}
          className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm text-ink-2"
        >
          <option value="" disabled>
            + Adicionar tabela
          </option>
          {groups.map(({ label, options }) => (
            <optgroup key={label} label={label}>
              {options.map((tabela) => (
                <option key={tabela} value={tabela}>
                  {tabelaDisplayLabel(tabela)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </div>
  )
}

function SidePicker({ side }: { side: SourceFile }) {
  const setSide = useComparisonStore((state) => state.setSide)

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Desconto comparado">
      <span className="text-sm text-muted">Comparar por</span>
      {SIDES.map(({ value, label }) => (
        <ToggleButton key={value} isActive={side === value} onClick={() => setSide(value)}>
          {label}
        </ToggleButton>
      ))}
    </div>
  )
}

function ToggleButton({ isActive, onClick, children }: { isActive: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        isActive ? 'bg-accent-solid text-on-accent' : 'bg-subtle text-ink-2 hover:bg-line'
      }`}
    >
      {children}
    </button>
  )
}

function describeResult({ tabelas, categories, highestAverageIn, equalCount }: TabelaComparison, side: SourceFile): string {
  if (categories.length === 0) return 'Estas tabelas não têm nenhuma categoria em comum'
  if (equalCount === categories.length) return `${joinTabelas(tabelas.map(({ tabela }) => tabela))} são iguais`
  if (highestAverageIn.length === tabelas.length) return 'A média é a mesma'

  const isPlural = highestAverageIn.length > 1
  const verb = side === 'fidelidade' ? (isPlural ? 'dão mais desconto' : 'dá mais desconto') : isPlural ? 'têm o maior Limite' : 'tem o maior Limite'
  return `${joinTabelas(highestAverageIn)} ${verb} na média`
}

function ComparisonSummary({ comparison, side }: { comparison: TabelaComparison; side: SourceFile }) {
  const { tabelas, categories, highestAverageIn, equalCount, tiedCount } = comparison
  const hasSingleHighest = highestAverageIn.length < tabelas.length
  const sideLabel = side === 'fidelidade' ? 'Fidelidade' : 'Limite'

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-xl font-semibold tracking-tight text-ink">{describeResult(comparison, side)}</h3>

      {categories.length > 0 && (
        <>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tabelas.map(({ tabela, average, leadCount }) => {
              const isHighest = hasSingleHighest && highestAverageIn.includes(tabela)
              return (
                <li key={tabela} className={`rounded-md border p-4 ${isHighest ? 'border-ink' : 'border-line'}`}>
                  <p className="text-sm text-ink-2">{tabelaDisplayLabel(tabela)}</p>
                  <p className={`mt-1 text-3xl tracking-tight text-ink tabular-nums ${isHighest ? 'font-bold' : 'font-medium'}`}>
                    {formatPercentage(average)}
                    {isHighest && <HighestMark />}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Maior em {formatCount(leadCount)} {leadCount === 1 ? 'categoria' : 'categorias'}
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-sm text-ink-2">
            Média de {sideLabel} em {formatCount(categories.length)}{' '}
            {categories.length === 1 ? 'categoria' : 'categorias'} em comum. O desconto é igual em {formatCount(equalCount)}
            {tiedCount > 0 && ` e o maior é dividido entre tabelas em ${formatCount(tiedCount)}`}.
          </p>
        </>
      )}
      <PartialCategoriesNotice count={comparison.partialCount} />
    </section>
  )
}

function PartialCategoriesNotice({ count }: { count: number }) {
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  if (count === 0) return null

  return (
    <p className="mt-2 text-sm text-warn">
      <span aria-hidden="true">⚠ </span>
      {count === 1
        ? '1 categoria ficou de fora porque falta em alguma delas.'
        : `${formatCount(count)} categorias ficaram de fora porque faltam em alguma delas.`}{' '}
      <button type="button" onClick={() => setActiveSection('categorias-ausentes')} className="link">
        Ver categorias ausentes
      </button>
    </p>
  )
}

function HighestMark() {
  return (
    <>
      <span aria-hidden="true" className="ml-1.5 align-middle text-[0.65em]">
        ▲
      </span>
      <span className="sr-only"> (maior)</span>
    </>
  )
}

/** `useSortableRows` ordena por propriedade: cada tabela vira uma coluna com a sua posição. */
type ComparisonRow = ComparedCategory & Record<`value${number}`, number>

interface ComparisonTableProps {
  comparison: TabelaComparison
  tabelas: string[]
  side: SourceFile
}

function ComparisonTable({ comparison, tabelas, side }: ComparisonTableProps) {
  const [onlyDifferent, setOnlyDifferent] = useState(false)
  const [searchText, setSearchText] = useState('')

  const rows = useMemo(() => {
    const needle = normalizeSearchText(searchText.trim())
    return comparison.categories
      .filter(({ code, description, difference }) => {
        if (onlyDifferent && difference === 0) return false
        return needle === '' || normalizeSearchText(description).includes(needle) || String(code).includes(needle)
      })
      .map(
        (category): ComparisonRow =>
          Object.assign({}, category, Object.fromEntries(category.values.map((value, index) => [`value${index}`, value]))),
      )
  }, [comparison.categories, onlyDifferent, searchText])

  const { sorted, sortKey, direction, toggleSort } = useSortableRows<
    ComparisonRow,
    'code' | 'description' | 'difference' | `value${number}`
  >(rows, 'difference', 'desc')
  const headerProps = { sortKey, direction, onSort: toggleSort }

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h3 className="text-lg font-semibold tracking-tight text-ink">Categoria por categoria</h3>
        <ComparisonExportButton comparison={comparison} categories={sorted} tabelas={tabelas} side={side} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="flex gap-2" role="group" aria-label="Categorias mostradas">
          <ToggleButton isActive={!onlyDifferent} onClick={() => setOnlyDifferent(false)}>
            Todas
          </ToggleButton>
          <ToggleButton isActive={onlyDifferent} onClick={() => setOnlyDifferent(true)}>
            Só as diferentes
          </ToggleButton>
        </div>
        <input
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          aria-label="Buscar por categoria ou código"
          placeholder="Buscar por categoria ou código..."
          className="w-full max-w-xs rounded-md border border-line-strong px-3 py-1.5 text-sm text-ink-2"
        />
        <span className="ml-auto text-xs text-muted" role="status">
          {formatCount(sorted.length)} {sorted.length === 1 ? 'categoria' : 'categorias'}
        </span>
      </div>

      {/* `relative` prende aqui os textos para leitor de tela, que são absolutos e esticariam a página. */}
      <div className="relative mt-4 max-h-[max(24rem,calc(100vh-12rem))] overflow-auto rounded-md border border-line">
        <table className="min-w-full divide-y divide-line text-left text-sm max-xl:[&_td]:px-1.5 max-xl:[&_th]:px-1.5">
          <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_var(--line)]">
            <tr>
              <SortableTableHeader label="Código" columnKey="code" {...headerProps} />
              <SortableTableHeader label="Categoria" columnKey="description" {...headerProps} />
              {tabelas.map((tabela, index) => (
                <SortableTableHeader
                  key={tabela}
                  label={tabelaDisplayLabel(tabela)}
                  columnKey={`value${index}`}
                  align="right"
                  canWrap
                  {...headerProps}
                />
              ))}
              <SortableTableHeader label="Diferença" columnKey="difference" align="right" {...headerProps} />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={tabelas.length + 3} className="px-3 py-6 text-center text-sm text-muted">
                  {searchText.trim() === ''
                    ? 'Nenhuma categoria com desconto diferente.'
                    : `Nenhuma categoria encontrada para a busca "${searchText}".`}
                </td>
              </tr>
            ) : (
              sorted.map(({ code, description, values, highestIn, difference }) => (
                <tr key={code} className="hover:bg-subtle">
                  <td className="px-3 py-2 text-ink-2 tabular-nums">{code}</td>
                  <td className="px-3 py-2 text-ink">{description}</td>
                  {tabelas.map((tabela, index) => (
                    <ValueCell key={tabela} value={values[index]} isHighest={highestIn.includes(tabela)} />
                  ))}
                  <td className={`px-3 py-2 text-right whitespace-nowrap tabular-nums ${difference === 0 ? 'text-muted' : 'text-ink'}`}>
                    {difference === 0 ? 'Igual' : formatPoints(difference)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** O espaço da marca é reservado em todas as linhas, para os números ficarem alinhados. */
function ValueCell({ value, isHighest }: { value: number; isHighest: boolean }) {
  return (
    <td className={`px-3 py-2 text-right whitespace-nowrap tabular-nums ${isHighest ? 'font-semibold text-ink' : 'text-ink-2'}`}>
      {formatPercentage(value)}
      <span className="ml-1 inline-block w-3 text-[0.65em]" aria-hidden="true">
        {isHighest && '▲'}
      </span>
      {isHighest && <span className="sr-only"> (maior)</span>}
    </td>
  )
}

function ComparisonExportButton(input: Parameters<typeof exportComparisonToExcel>[0]) {
  const [status, setStatus] = useState<'ocioso' | 'exportando' | 'erro'>('ocioso')

  async function handleClick() {
    setStatus('exportando')
    try {
      await exportComparisonToExcel(input)
      setStatus('ocioso')
    } catch {
      setStatus('erro')
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={status === 'exportando' || input.categories.length === 0}
        className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-subtle disabled:opacity-60"
      >
        {status === 'exportando' ? 'Gerando arquivo...' : 'Exportar para Excel'}
      </button>
      {status === 'erro' && (
        <p role="alert" className="text-xs text-danger">
          Não foi possível gerar o arquivo. Tente de novo.
        </p>
      )}
    </div>
  )
}

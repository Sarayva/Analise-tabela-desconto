import { useMemo, useState } from 'react'
import {
  analyzeMissingCategories,
  type CategoryPresence,
  type IncompleteCategory,
  type TabelaAbsence,
} from '../../domain/analyzeMissingCategories'
import { findNextTarget, listMissingTargets, listTabelasToFill, type MissingTarget } from '../../domain/missingTargets'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { Adjustment, DiscountRecord } from '../../domain/types'
import { useAdjustmentsStore } from '../../state/useAdjustmentsStore'
import { formatCount } from './format'
import { MissingCategoryPanel } from './MissingCategoryPanel'
import { normalizeSearchText } from './normalizeSearchText'

interface MissingCategoriesSummaryProps {
  /** Todos os registros, sem filtro: a comparação só vale com todas as tabelas. */
  allRecords: DiscountRecord[]
}

/** O último preenchimento, com o que havia antes para poder desfazer. */
interface SavedFill {
  description: string
  tabelas: string[]
  previous: Record<string, Adjustment | null>
}

/** Categorias que não estão em todas as tabelas: por tabela, quantas faltam; por categoria, onde faltam. */
export function MissingCategoriesSummary({ allRecords }: MissingCategoriesSummaryProps) {
  const adjustments = useAdjustmentsStore((state) => state.adjustments)
  const { totalCategories, incompleteCategories, byTabela } = useMemo(
    () => analyzeMissingCategories(allRecords, adjustments),
    [allRecords, adjustments],
  )
  const saveAdjustments = useAdjustmentsStore((state) => state.saveAdjustments)
  const [selectedTabela, setSelectedTabela] = useState<string | null>(null)
  const [searchText, setSearchText] = useState('')
  const [target, setTarget] = useState<MissingTarget | null>(null)
  const [savedFill, setSavedFill] = useState<SavedFill | null>(null)

  const visibleCategories = useMemo(
    () => filterCategories(incompleteCategories, selectedTabela, searchText),
    [incompleteCategories, selectedTabela, searchText],
  )
  const targetCategory = target && incompleteCategories.find(({ code }) => code === target.categoryCode)

  function handleSave(changes: Record<string, Adjustment>, filledTabelas: string[], next: MissingTarget | null) {
    if (!targetCategory) return
    setSavedFill({
      description: targetCategory.description,
      tabelas: filledTabelas,
      previous: Object.fromEntries(Object.keys(changes).map((key) => [key, adjustments[key] ?? null])),
    })
    saveAdjustments(changes)
    setTarget(next)
  }

  const savedNotice = savedFill && (
    <SavedFillNotice
      savedFill={savedFill}
      onUndo={() => {
        saveAdjustments(savedFill.previous)
        setSavedFill(null)
      }}
    />
  )

  if (incompleteCategories.length === 0) {
    return (
      <section className="rounded-lg border border-line bg-surface p-5">
        <h3 className="text-lg font-semibold tracking-tight text-ink">Nenhuma categoria ausente</h3>
        <p className="mt-1 text-sm text-muted">
          Todas as tabelas têm as mesmas {formatCount(totalCategories)} categorias, na Fidelidade e no Limite.
        </p>
        {savedNotice}
      </section>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-line bg-surface p-5">
        <p className="text-base text-ink-2">
          <span className="mr-1 text-4xl font-bold tracking-tight text-ink">
            {formatCount(incompleteCategories.length)}
          </span>{' '}
          de {formatCount(totalCategories)} categorias não estão em todas as tabelas
        </p>
        <p className="mt-2 text-sm text-muted">
          Todas as {formatCount(byTabela.length)} tabelas deveriam ter as mesmas categorias, na Fidelidade e no Limite.
        </p>
        {savedNotice}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[15rem_1fr] xl:grid-cols-[18rem_1fr] 2xl:grid-cols-[20rem_1fr]">
        <TabelaList tabelas={byTabela} selectedTabela={selectedTabela} onSelect={setSelectedTabela} />
        <CategoryList
          categories={visibleCategories}
          tabela={selectedTabela}
          onClearTabela={() => setSelectedTabela(null)}
          searchText={searchText}
          onSearch={setSearchText}
          onFix={(category) =>
            setTarget({ categoryCode: category.code, tabela: selectedTabela ?? listTabelasToFill(category)[0] })
          }
        />
      </div>

      {target && targetCategory && (
        <MissingCategoryPanel
          category={targetCategory}
          tabela={target.tabela}
          records={allRecords}
          isTabelaFixed={selectedTabela !== null}
          getNextTarget={(filledTabelas) =>
            findNextTarget(listMissingTargets(visibleCategories, selectedTabela), target, filledTabelas)
          }
          onSelectTarget={setTarget}
          onSave={handleSave}
          onClose={() => setTarget(null)}
        >
          {savedNotice}
        </MissingCategoryPanel>
      )}
    </div>
  )
}

function filterCategories(
  categories: IncompleteCategory[],
  tabela: string | null,
  searchText: string,
): IncompleteCategory[] {
  const needle = normalizeSearchText(searchText.trim())
  return categories.filter(({ code, description, fidelity, limit }) => {
    if (tabela !== null && !fidelity.missingIn.includes(tabela) && !limit.missingIn.includes(tabela)) return false
    return needle === '' || normalizeSearchText(description).includes(needle) || String(code).includes(needle)
  })
}

function SavedFillNotice({ savedFill, onUndo }: { savedFill: SavedFill; onUndo: () => void }) {
  return (
    <p role="status" className="mt-4 rounded-md border border-ok-line bg-ok-soft px-3 py-2 text-sm text-ink">
      <span className="font-medium text-ok">✓ Salvo:</span> {savedFill.description} em{' '}
      {savedFill.tabelas.map(tabelaDisplayLabel).join(', ')}.{' '}
      <button type="button" onClick={onUndo} className="link">
        Desfazer
      </button>
    </p>
  )
}

interface TabelaListProps {
  tabelas: TabelaAbsence[]
  selectedTabela: string | null
  onSelect: (tabela: string | null) => void
}

function TabelaList({ tabelas, selectedTabela, onSelect }: TabelaListProps) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Faltam em cada tabela</h3>
      <p className="mt-1 text-sm text-muted">Clique numa tabela para ver só o que falta nela.</p>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="border-b border-line text-xs text-ink-2">
          <tr>
            <th scope="col" className="py-2 pl-2 font-medium">Tabela</th>
            <th scope="col" className="px-2 py-2 text-right font-medium">Fidelidade</th>
            <th scope="col" className="py-2 pr-2 text-right font-medium">Limite</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {tabelas.map(({ tabela, missingInFidelity, missingInLimit }) => {
            const isSelected = tabela === selectedTabela
            return (
              <tr key={tabela} className={isSelected ? 'bg-subtle' : 'hover:bg-subtle'}>
                <td className="p-0">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(isSelected ? null : tabela)}
                    className={`w-full py-2 pl-2 text-left text-ink ${isSelected ? 'font-semibold' : ''}`}
                  >
                    {tabelaDisplayLabel(tabela)}
                  </button>
                </td>
                <AbsenceCount count={missingInFidelity} />
                <AbsenceCount count={missingInLimit} />
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function AbsenceCount({ count }: { count: number }) {
  return (
    <td className={`px-2 py-2 text-right tabular-nums ${count > 0 ? 'font-semibold text-ink' : 'text-muted'}`}>
      {formatCount(count)}
    </td>
  )
}

interface CategoryListProps {
  /** Já filtradas pela tabela e pela busca. */
  categories: IncompleteCategory[]
  /** Tabela escolhida na lista ao lado, ou `null` para todas. */
  tabela: string | null
  onClearTabela: () => void
  searchText: string
  onSearch: (text: string) => void
  onFix: (category: IncompleteCategory) => void
}

function CategoryList({ categories, tabela, onClearTabela, searchText, onSearch, onFix }: CategoryListProps) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">
        {tabela === null ? 'Onde falta cada categoria' : `O que falta em ${tabelaDisplayLabel(tabela)}`}
      </h3>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={searchText}
          onChange={(event) => onSearch(event.target.value)}
          aria-label="Buscar por categoria ou código"
          placeholder="Buscar por categoria ou código..."
          className="w-full max-w-xs rounded-md border border-line-strong px-3 py-1.5 text-sm text-ink-2"
        />
        {tabela !== null && (
          <button
            type="button"
            onClick={onClearTabela}
            className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
          >
            Mostrar todas as tabelas
          </button>
        )}
        <span className="ml-auto text-xs text-muted" role="status">
          {formatCount(categories.length)} {categories.length === 1 ? 'categoria' : 'categorias'}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto border-y border-line">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-subtle text-xs text-ink-2">
            <tr>
              <th scope="col" className="px-2 xl:px-3 py-2 text-right font-medium">Código</th>
              <th scope="col" className="px-2 xl:px-3 py-2 font-medium">Categoria</th>
              <th scope="col" className="w-[25%] xl:w-[27%] px-2 xl:px-3 py-2 font-medium">Fidelidade</th>
              <th scope="col" className="w-[25%] xl:w-[27%] px-2 xl:px-3 py-2 font-medium">Limite</th>
              <th scope="col" className="hidden py-2 pr-2 xl:table-cell">
                <span className="sr-only">Corrigir</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-sm text-muted">
                  {searchText.trim() === '' ? 'Não falta nenhuma categoria nesta tabela.' : `Nenhuma categoria encontrada para a busca "${searchText}".`}
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category.code} className="align-top hover:bg-subtle">
                  <td className="px-2 xl:px-3 py-2 text-right tabular-nums text-ink-2">{category.code}</td>
                  <td className="px-2 xl:px-3 py-2 wrap-break-word text-ink">
                    {category.description}
                    {/* Em telas estreitas a coluna do botão não cabe. */}
                    <span className="mt-1 block xl:hidden">
                      <FixButton category={category} onFix={onFix} />
                    </span>
                  </td>
                  <PresenceCell presence={category.fidelity} />
                  <PresenceCell presence={category.limit} />
                  <td className="hidden py-1.5 pr-2 text-right xl:table-cell">
                    <FixButton category={category} onFix={onFix} />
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

function FixButton({ category, onFix }: { category: IncompleteCategory; onFix: (category: IncompleteCategory) => void }) {
  return (
    <button
      type="button"
      onClick={() => onFix(category)}
      aria-label={`Corrigir ${category.description}`}
      className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-sm font-medium text-ink-2 hover:bg-subtle"
    >
      Corrigir
    </button>
  )
}

/** Diz o lado mais curto: "Só existe em Loanda" informa mais que a lista das outras 13 tabelas. */
function PresenceCell({ presence: { presentIn, missingIn } }: { presence: CategoryPresence }) {
  if (missingIn.length === 0) return <td className="px-2 xl:px-3 py-2 text-muted">Em todas</td>
  if (presentIn.length === 0) return <td className="px-2 xl:px-3 py-2 font-medium text-danger">Não existe em nenhuma</td>

  const isMostlyMissing = presentIn.length < missingIn.length
  return (
    <td className="px-2 xl:px-3 py-2 text-ink-2">
      <span className="font-medium text-danger">{isMostlyMissing ? 'Só existe em' : 'Falta em'}</span>{' '}
      {(isMostlyMissing ? presentIn : missingIn).map(tabelaDisplayLabel).join(', ')}
    </td>
  )
}

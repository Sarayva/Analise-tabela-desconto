import { useMemo } from 'react'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import type { SituationFilterValue } from '../../domain/filterRecords'
import { NO_CITY_SELECTION, selectByCity, selectByStore } from '../../domain/resolveCityFilterSelection'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { useFilterStore } from '../../state/useFilterStore'
import { formatCount } from './format'

const SITUATION_OPTIONS: { value: SituationFilterValue; label: string }[] = [
  { value: 'inconsistencia', label: 'Inconsistência' },
  { value: 'sem_espaco_adicional', label: 'Sem espaço adicional' },
  { value: 'regular', label: 'Regular' },
  { value: 'sem_par', label: 'Sem par (só em um arquivo)' },
]

interface FilterBarProps {
  /** Cidades e categorias disponíveis — sempre a partir dos dados completos, para as opções não encolherem ao filtrar. */
  fullMatrix: CityCategoryMatrix
  /** Cada loja da base oficial com a tabela resolvida — dirige o filtro em cascata Cidade → Loja. Vazio se a base de lojas (enviada em Dados) ainda não foi carregada. */
  storeTabelas: StoreTabela[]
  /** Registros que passaram pelos filtros atuais. */
  visibleRecords: DiscountRecord[]
  totalCount: number
  /** Telas que comparam todas as cidades usam só o filtro de Categoria; os outros não aparecem. */
  onlyCategory: boolean
}

export function FilterBar({ fullMatrix, storeTabelas, visibleRecords, totalCount, onlyCategory }: FilterBarProps) {
  const city = useFilterStore((state) => state.city)
  const realCity = useFilterStore((state) => state.realCity)
  const storeCode = useFilterStore((state) => state.storeCode)
  const categoryCode = useFilterStore((state) => state.categoryCode)
  const situation = useFilterStore((state) => state.situation)
  const setCitySelection = useFilterStore((state) => state.setCitySelection)
  const setCategoryCode = useFilterStore((state) => state.setCategoryCode)
  const setSituation = useFilterStore((state) => state.setSituation)
  const reset = useFilterStore((state) => state.reset)

  const hasStoreDirectory = storeTabelas.length > 0
  const hasCityFilter = city !== null || realCity !== null
  const hasActiveFilter = categoryCode !== null || (!onlyCategory && (hasCityFilter || situation !== null))
  const ignoresActiveFilter = onlyCategory && (hasCityFilter || situation !== null)
  const selectedCategory = fullMatrix.categories.find((c) => c.code === categoryCode) ?? null
  const selectedCategoryDescription = selectedCategory ? `${selectedCategory.code} — ${selectedCategory.description}` : null
  const selectedStore = storeCode !== null ? storeTabelas.find((s) => s.storeCode === storeCode) : undefined

  const visibleCities = new Set(visibleRecords.map((record) => record.city)).size
  const visibleCategories = new Set(visibleRecords.map((record) => record.categoryCode)).size

  const cityOptions = useMemo(
    () =>
      Array.from(new Set(storeTabelas.map((s) => s.city)))
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ value: c, label: c })),
    [storeTabelas],
  )

  const storesInRealCity = useMemo(
    () =>
      realCity === null
        ? []
        : storeTabelas.filter((s) => s.city === realCity).sort((a, b) => a.storeCode - b.storeCode),
    [storeTabelas, realCity],
  )

  // Sem a base de lojas carregada (enviada em Dados), cai de volta pro filtro
  // direto por tabela — ordenado pelo nome de exibição (não pelo nome bruto),
  // pra Maringá ficar agrupado sob "Maringá — ..." em vez de espalhado.
  const tabelaFallbackOptions = useMemo(
    () =>
      fullMatrix.cities
        .map((c) => ({ value: c, label: tabelaDisplayLabel(c) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
    [fullMatrix.cities],
  )

  return (
    <div className="border-b border-line pb-5">
      {!onlyCategory && (hasCityFilter || categoryCode !== null) && (
        <Breadcrumb
          city={city}
          realCity={realCity}
          storeLabel={selectedStore ? `${selectedStore.storeCode} — ${selectedStore.storeName}` : null}
          categoryDescription={selectedCategoryDescription}
          onGoToOverview={reset}
          onGoToCity={() =>
            setCitySelection(realCity !== null ? selectByCity(realCity, storeTabelas) : NO_CITY_SELECTION)
          }
          onGoToStore={() => setCategoryCode(null)}
        />
      )}

      <div className="flex flex-wrap items-end gap-3">
        {onlyCategory ? null : hasStoreDirectory ? (
          <>
            <FilterSelect
              label="Cidade"
              value={realCity ?? ''}
              onChange={(value) =>
                setCitySelection(value === '' ? NO_CITY_SELECTION : selectByCity(value, storeTabelas))
              }
              options={[{ value: '', label: 'Todas' }, ...cityOptions]}
            />
            {realCity !== null && (
              <FilterSelect
                label="Loja"
                value={storeCode !== null ? String(storeCode) : ''}
                onChange={(value) =>
                  setCitySelection(
                    value === '' ? selectByCity(realCity, storeTabelas) : selectByStore(Number(value), storeTabelas),
                  )
                }
                options={[
                  { value: '', label: storesInRealCity.length > 1 ? 'Selecionar...' : 'Todas' },
                  ...storesInRealCity.map((s) => ({
                    value: String(s.storeCode),
                    label: `${s.storeCode} — ${s.storeName}`,
                  })),
                ]}
              />
            )}
          </>
        ) : (
          <FilterSelect
            label="Cidade"
            value={city ?? ''}
            onChange={(value) =>
              setCitySelection(value === '' ? NO_CITY_SELECTION : { city: value, realCity: null, storeCode: null })
            }
            options={[{ value: '', label: 'Todas' }, ...tabelaFallbackOptions]}
          />
        )}

        <FilterSelect
          label="Categoria"
          value={categoryCode !== null ? String(categoryCode) : ''}
          onChange={(value) => setCategoryCode(value === '' ? null : Number(value))}
          options={[
            { value: '', label: 'Todas' },
            ...fullMatrix.categories.map((c) => ({ value: String(c.code), label: `${c.code} — ${c.description}` })),
          ]}
        />
        {!onlyCategory && (
          <FilterSelect
            label="Situação"
            value={situation ?? ''}
            onChange={(value) => setSituation(value === '' ? null : (value as SituationFilterValue))}
            options={[{ value: '', label: 'Todas' }, ...SITUATION_OPTIONS]}
          />
        )}

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onlyCategory ? () => setCategoryCode(null) : reset}
            className="pb-1.5 text-xs link"
          >
            Limpar filtros
          </button>
        )}

        {ignoresActiveFilter && (
          <p className="pb-1.5 text-xs text-muted">
            Aqui aparecem todas as cidades: os filtros de Cidade e Situação das outras telas não se aplicam.
          </p>
        )}

        <span className="ml-auto pb-1.5 text-xs text-muted">
          {visibleCities} {visibleCities === 1 ? 'cidade' : 'cidades'}, {visibleCategories}{' '}
          {visibleCategories === 1 ? 'categoria' : 'categorias'}, {formatCount(visibleRecords.length)} de{' '}
          {formatCount(totalCount)} registros
        </span>
      </div>
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-[10rem] rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink-2"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function Breadcrumb({
  city,
  realCity,
  storeLabel,
  categoryDescription,
  onGoToOverview,
  onGoToCity,
  onGoToStore,
}: {
  city: string | null
  realCity: string | null
  storeLabel: string | null
  categoryDescription: string | null
  onGoToOverview: () => void
  onGoToCity: () => void
  onGoToStore: () => void
}) {
  // Cidade oficial, quando resolvida; senão cai pro nome da tabela direto
  // (atalho por tabela sem base de lojas carregada, ou tabela sem loja associada).
  const cityLabel = realCity ?? (city !== null ? tabelaDisplayLabel(city) : null)

  return (
    <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-sm" aria-label="Navegação de detalhamento">
      <button
        type="button"
        onClick={onGoToOverview}
        className={!cityLabel ? 'font-medium text-ink' : 'link'}
      >
        Todas as cidades
      </button>
      {cityLabel && (
        <>
          <span className="text-muted">→</span>
          <button
            type="button"
            onClick={onGoToCity}
            className={!storeLabel && !categoryDescription ? 'font-medium text-ink' : 'link'}
          >
            {cityLabel}
          </button>
        </>
      )}
      {storeLabel && (
        <>
          <span className="text-muted">→</span>
          <button
            type="button"
            onClick={onGoToStore}
            className={!categoryDescription ? 'font-medium text-ink' : 'link'}
          >
            {storeLabel}
          </button>
        </>
      )}
      {categoryDescription && (
        <>
          <span className="text-muted">→</span>
          <span className="font-medium text-ink">{categoryDescription}</span>
        </>
      )}
    </nav>
  )
}

import { useMemo } from 'react'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import type { SituationFilterValue } from '../../domain/filterRecords'
import { NO_CITY_SELECTION, selectByCity, selectByStore } from '../../domain/resolveCityFilterSelection'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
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
  /** Cada loja da base oficial com a tabela resolvida — dirige o filtro em cascata Cidade → Loja. Vazio se a base de lojas (Configurações) ainda não foi carregada. */
  storeTabelas: StoreTabela[]
  visibleCount: number
  totalCount: number
}

export function FilterBar({ fullMatrix, storeTabelas, visibleCount, totalCount }: FilterBarProps) {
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
  const hasActiveFilter = city !== null || realCity !== null || categoryCode !== null || situation !== null
  const selectedCategory = fullMatrix.categories.find((c) => c.code === categoryCode) ?? null
  const selectedCategoryDescription = selectedCategory ? `${selectedCategory.code} — ${selectedCategory.description}` : null
  const selectedStore = storeCode !== null ? storeTabelas.find((s) => s.storeCode === storeCode) : undefined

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

  // Sem a base de lojas carregada (Configurações), cai de volta pro filtro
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
    <div className="rounded-lg border border-slate-200 bg-white p-4">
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

      <div className="mt-3 flex flex-wrap items-end gap-3">
        {hasStoreDirectory ? (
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
        <FilterSelect
          label="Situação"
          value={situation ?? ''}
          onChange={(value) => setSituation(value === '' ? null : (value as SituationFilterValue))}
          options={[{ value: '', label: 'Todas' }, ...SITUATION_OPTIONS]}
        />

        {hasActiveFilter && (
          <button type="button" onClick={reset} className="pb-1.5 text-xs text-blue-600 hover:underline">
            Limpar filtros
          </button>
        )}

        <span className="ml-auto pb-1.5 text-xs text-slate-500">
          Mostrando {formatCount(visibleCount)} de {formatCount(totalCount)} registros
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
    <label className="flex flex-col gap-1 text-xs text-slate-500">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-[10rem] rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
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
    <nav className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Navegação de detalhamento">
      <button
        type="button"
        onClick={onGoToOverview}
        className={!cityLabel ? 'font-medium text-slate-800' : 'text-blue-600 hover:underline'}
      >
        Visão geral
      </button>
      {cityLabel && (
        <>
          <span className="text-slate-400">→</span>
          <button
            type="button"
            onClick={onGoToCity}
            className={!storeLabel && !categoryDescription ? 'font-medium text-slate-800' : 'text-blue-600 hover:underline'}
          >
            {cityLabel}
          </button>
        </>
      )}
      {storeLabel && (
        <>
          <span className="text-slate-400">→</span>
          <button
            type="button"
            onClick={onGoToStore}
            className={!categoryDescription ? 'font-medium text-slate-800' : 'text-blue-600 hover:underline'}
          >
            {storeLabel}
          </button>
        </>
      )}
      {categoryDescription && (
        <>
          <span className="text-slate-400">→</span>
          <span className="font-medium text-slate-800">{categoryDescription}</span>
        </>
      )}
    </nav>
  )
}

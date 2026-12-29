import { useMemo, useState } from 'react'
import { analyzeMissingCategories } from '../../domain/analyzeMissingCategories'
import type { CityCategoryMatrix } from '../../domain/buildCityCategoryMatrix'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { formatCount } from './format'

interface MissingCategoriesSummaryProps {
  matrix: CityCategoryMatrix
}

const INITIAL_LIMIT = 10

export function MissingCategoriesSummary({ matrix }: MissingCategoriesSummaryProps) {
  const analysis = useMemo(() => analyzeMissingCategories(matrix), [matrix])
  const citiesWithMissing = analysis.byCity.filter((city) => city.missingCategories.length > 0)

  if (citiesWithMissing.length === 0) {
    return (
      <section className="rounded-lg border border-line bg-surface p-5">
        <h3 className="text-lg font-semibold tracking-tight text-ink">Nenhuma categoria ausente</h3>
        <p className="mt-1 text-sm text-muted">Todas as cidades têm todas as categorias registradas.</p>
      </section>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-2">
        Uma categoria está ausente quando não aparece para a cidade nem na Fidelidade nem no Limite. Pode ser uma falha no
        cadastro ou uma escolha comercial, então vale conferir.
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AbsenceList
          title="Por cidade"
          description="Clique para ver quais categorias faltam"
          items={citiesWithMissing.map((city) => ({
            key: city.city,
            label: tabelaDisplayLabel(city.city),
            details: city.missingCategories.map((category) => `${category.code} — ${category.description}`),
          }))}
        />
        <AbsenceList
          title="Por categoria"
          description="Clique para ver em quais cidades falta"
          items={analysis.categoriesWithAnyAbsence.map((category) => ({
            key: String(category.code),
            label: `${category.code} — ${category.description}`,
            details: category.missingInCities.map(tabelaDisplayLabel),
          }))}
        />
      </div>

      {analysis.exclusiveCategories.length > 0 && (
        <section className="rounded-lg border border-line bg-surface p-5">
          <h3 className="text-lg font-semibold tracking-tight text-ink">Categorias de uma única cidade</h3>
          <ul className="mt-3 divide-y divide-line text-sm">
            {analysis.exclusiveCategories.map((category) => (
              <li key={category.code} className="flex items-center justify-between gap-3 py-2">
                <span className="text-ink-2">
                  {category.code} — {category.description}
                </span>
                <span className="shrink-0 font-medium text-ink">{tabelaDisplayLabel(category.presentInCities[0])}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

interface AbsenceItem {
  key: string
  label: string
  details: string[]
}

/** Lista da maior ausência para a menor, cada item abrindo o que falta. */
function AbsenceList({ title, description, items }: { title: string; description: string; items: AbsenceItem[] }) {
  const [showAll, setShowAll] = useState(false)
  const visibleItems = showAll ? items : items.slice(0, INITIAL_LIMIT)

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">{title}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>

      <ul className="mt-3 divide-y divide-line text-sm">
        {visibleItems.map((item) => (
          <li key={item.key}>
            <details>
              <summary className="cursor-pointer py-2 text-ink-2 hover:text-ink">
                {item.label}
                <span className="float-right font-semibold text-ink tabular-nums">
                  {formatCount(item.details.length)}
                </span>
              </summary>
              <ul className="max-h-64 overflow-auto pb-3 pl-4 text-xs leading-relaxed text-muted">
                {item.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>

      {items.length > INITIAL_LIMIT && (
        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          className="mt-3 text-sm link"
        >
          {showAll ? `Mostrar só as ${INITIAL_LIMIT} primeiras` : `Mostrar todas (${formatCount(items.length)})`}
        </button>
      )}
    </section>
  )
}

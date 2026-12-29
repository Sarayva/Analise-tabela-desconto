import { useMemo } from 'react'
import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import type { CitySummary } from '../../domain/summarizeByCity'
import { formatPercentage, formatPoints } from './format'

interface StoreOverviewSectionProps {
  stores: StoreTabela[]
  citySummaries: CitySummary[]
  /** Cidade/loja escolhidas no filtro do topo (FilterBar) — a lista respeita a mesma seleção, sem filtro próprio. */
  realCity: string | null
  storeCode: number | null
}

/**
 * GAP por loja, não por cidade: cada loja da base oficial aparece com a
 * tabela de desconto que se aplica a ela e o GAP dessa tabela (o desconto em
 * si é o mesmo pra todas as lojas de uma tabela — não existe desconto por
 * loja individual, só por tabela).
 */
export function StoreOverviewSection({ stores, citySummaries, realCity, storeCode }: StoreOverviewSectionProps) {
  const summaryByTabela = useMemo(() => new Map(citySummaries.map((summary) => [summary.city, summary])), [citySummaries])

  if (stores.length === 0) {
    return (
      <section className="rounded-lg border border-line bg-surface p-5 text-sm text-ink-2">
        O GAP por loja aparece quando a lista de lojas estiver na tela Dados.
      </section>
    )
  }

  const visibleStores =
    storeCode !== null
      ? stores.filter((store) => store.storeCode === storeCode)
      : realCity !== null
        ? stores.filter((store) => store.city === realCity)
        : stores
  const groups = groupByCity(visibleStores)
  const showGroupHeader = realCity === null

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">GAP por loja</h3>
      <p className="mt-1 text-sm text-muted">Cada loja usa os descontos da tabela em que está.</p>

      <div className="mt-4 max-h-[32rem] overflow-auto rounded-md border border-line">
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 bg-surface text-xs text-muted shadow-[0_1px_0_var(--line)]">
            <tr>
              <th className="px-3 py-2 font-medium">Loja</th>
              <th className="px-3 py-2 font-medium">Tabela</th>
              <th className="px-3 py-2 text-right font-medium">Fidelidade</th>
              <th className="px-3 py-2 text-right font-medium">Limite</th>
              <th className="px-3 py-2 text-right font-medium">GAP</th>
            </tr>
          </thead>
          {groups.map(([city, cityStores]) => (
            <tbody key={city} className="divide-y divide-line border-b border-line last:border-b-0">
              {showGroupHeader && (
                <tr className="bg-subtle">
                  <th colSpan={5} scope="rowgroup" className="px-3 py-1.5 text-xs font-semibold text-ink">
                    {city}
                  </th>
                </tr>
              )}
              {cityStores.map((store) => {
                const summary = store.tabela ? summaryByTabela.get(store.tabela) : undefined
                return (
                  <tr key={store.storeCode}>
                    <td className="px-3 py-2 text-ink">
                      {store.storeCode} — {store.storeName}
                    </td>
                    <td className="px-3 py-2 text-ink-2">
                      {store.tabela ?? <span className="text-warn">sem tabela atribuída</span>}
                    </td>
                    <td className="px-3 py-2 text-right text-ink-2 tabular-nums">
                      {formatPercentage(summary?.averageFidelity ?? null)}
                    </td>
                    <td className="px-3 py-2 text-right text-ink-2 tabular-nums">
                      {formatPercentage(summary?.averageLimit ?? null)}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                      {formatPoints(summary?.averageGap ?? null)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  )
}

function groupByCity(stores: StoreTabela[]): [string, StoreTabela[]][] {
  const byCity = new Map<string, StoreTabela[]>()
  for (const store of stores) {
    const list = byCity.get(store.city) ?? []
    list.push(store)
    byCity.set(store.city, list)
  }
  for (const list of byCity.values()) {
    list.sort((a, b) => a.storeCode - b.storeCode)
  }
  return Array.from(byCity.entries()).sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
}

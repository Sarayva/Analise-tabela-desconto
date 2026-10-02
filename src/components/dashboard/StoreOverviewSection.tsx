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
      <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">
        Nenhuma loja configurada — suba a lista de lojas em <span className="font-medium">Configurações</span> para
        ver o GAP por loja.
      </div>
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
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-800">GAP por loja</h2>

      <div className="mt-4 flex flex-col gap-6">
        {groups.map(([city, cityStores]) => (
          <div key={city}>
            {showGroupHeader && <h3 className="mb-2 text-sm font-semibold text-slate-700">{city}</h3>}
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 font-medium text-slate-600">Loja</th>
                    <th className="px-3 py-2 font-medium text-slate-600">Tabela</th>
                    <th className="px-3 py-2 font-medium text-slate-600">Fidelidade</th>
                    <th className="px-3 py-2 font-medium text-slate-600">Limite</th>
                    <th className="px-3 py-2 font-medium text-slate-600">GAP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cityStores.map((store) => {
                    const summary = store.tabela ? summaryByTabela.get(store.tabela) : undefined
                    return (
                      <tr key={store.storeCode}>
                        <td className="px-3 py-2 text-slate-700">
                          {store.storeCode} — {store.storeName}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {store.tabela ?? <span className="text-amber-700">sem tabela atribuída</span>}
                        </td>
                        <td className="px-3 py-2 text-slate-700">{formatPercentage(summary?.averageFidelity ?? null)}</td>
                        <td className="px-3 py-2 text-slate-700">{formatPercentage(summary?.averageLimit ?? null)}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">{formatPoints(summary?.averageGap ?? null)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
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

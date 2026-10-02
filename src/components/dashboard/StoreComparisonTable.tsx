import type { StoreTabela } from '../../domain/resolveStoreTabelas'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import type { DiscountRecord } from '../../domain/types'
import { formatPercentage, formatPoints } from './format'

interface StoreComparisonTableProps {
  categories: { code: number; description: string }[]
  stores: StoreTabela[]
  getCell: (categoryCode: number, storeCode: number) => DiscountRecord | undefined
}

/**
 * Comparativo de poucas lojas específicas: números direto na tabela, sem
 * precisar passar o mouse — um heatmap de cor não ajuda a comparar 2 ou 3
 * lojas, só a olhar padrões entre muitas cidades de uma vez.
 */
export function StoreComparisonTable({ categories, stores, getCell }: StoreComparisonTableProps) {
  return (
    <div className="max-h-[560px] overflow-auto rounded-md border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            <th
              rowSpan={2}
              className="sticky left-0 z-10 w-16 min-w-[4rem] bg-slate-50 px-3 py-2 align-bottom font-medium text-slate-600"
            >
              Código
            </th>
            <th
              rowSpan={2}
              className="sticky left-16 z-10 bg-slate-50 px-3 py-2 align-bottom font-medium text-slate-600"
            >
              Categoria
            </th>
            {stores.map((store) => (
              <th
                key={store.storeCode}
                colSpan={3}
                className="border-l border-slate-200 px-3 py-1.5 text-center font-medium text-slate-700"
              >
                {store.storeCode} — {store.storeName}
                <span className="block text-[11px] font-normal text-slate-400">
                  {store.city} · Tabela: {store.tabela ? tabelaDisplayLabel(store.tabela) : 'sem tabela atribuída'}
                </span>
              </th>
            ))}
          </tr>
          <tr>
            {stores.map((store) => (
              <StoreColumnLabels key={store.storeCode} />
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {categories.map((category) => (
            <tr key={category.code}>
              <td className="sticky left-0 z-[1] w-16 min-w-[4rem] bg-white px-3 py-1.5 text-slate-500">
                {category.code}
              </td>
              <td className="sticky left-16 z-[1] bg-white px-3 py-1.5 text-slate-700">{category.description}</td>
              {stores.map((store) => {
                const cell = getCell(category.code, store.storeCode)
                return (
                  <StoreCells
                    key={store.storeCode}
                    fidelity={cell?.fidelityPercentage ?? null}
                    limit={cell?.limitPercentage ?? null}
                    gap={cell?.gap ?? null}
                  />
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StoreColumnLabels() {
  return (
    <>
      <th className="border-l border-slate-200 px-3 py-1 text-right text-[11px] font-normal text-slate-500">
        Fidelidade
      </th>
      <th className="px-3 py-1 text-right text-[11px] font-normal text-slate-500">Limite</th>
      <th className="px-3 py-1 text-right text-[11px] font-normal text-slate-500">GAP</th>
    </>
  )
}

function StoreCells({ fidelity, limit, gap }: { fidelity: number | null; limit: number | null; gap: number | null }) {
  return (
    <>
      <td className="border-l border-slate-100 px-3 py-1.5 text-right text-slate-700">{formatPercentage(fidelity)}</td>
      <td className="px-3 py-1.5 text-right text-slate-700">{formatPercentage(limit)}</td>
      <td className={`px-3 py-1.5 text-right font-medium ${gap !== null && gap < 0 ? 'text-red-600' : 'text-slate-800'}`}>
        {formatPoints(gap)}
      </td>
    </>
  )
}

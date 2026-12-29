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
    <div className="max-h-[560px] overflow-auto rounded-md border border-line">
      <table className="min-w-full divide-y divide-line text-left text-sm">
        <thead className="sticky top-0 z-10 bg-subtle">
          <tr>
            <th
              rowSpan={2}
              className="sticky left-0 z-10 w-16 min-w-[4rem] bg-subtle px-3 py-2 align-bottom font-medium text-ink-2"
            >
              Código
            </th>
            <th
              rowSpan={2}
              className="sticky left-16 z-10 bg-subtle px-3 py-2 align-bottom font-medium text-ink-2"
            >
              Categoria
            </th>
            {stores.map((store) => (
              <th
                key={store.storeCode}
                colSpan={3}
                className="border-l border-line px-3 py-1.5 text-center font-medium text-ink-2"
              >
                {store.storeCode} — {store.storeName}
                <span className="block text-[11px] font-normal text-muted">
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
        <tbody className="divide-y divide-line">
          {categories.map((category) => (
            <tr key={category.code}>
              <td className="sticky left-0 z-[1] w-16 min-w-[4rem] bg-surface px-3 py-1.5 text-muted">
                {category.code}
              </td>
              <td className="sticky left-16 z-[1] bg-surface px-3 py-1.5 text-ink-2">{category.description}</td>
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
      <th className="border-l border-line px-3 py-1 text-right text-[11px] font-normal text-muted">
        Fidelidade
      </th>
      <th className="px-3 py-1 text-right text-[11px] font-normal text-muted">Limite</th>
      <th className="px-3 py-1 text-right text-[11px] font-normal text-muted">GAP</th>
    </>
  )
}

function StoreCells({ fidelity, limit, gap }: { fidelity: number | null; limit: number | null; gap: number | null }) {
  return (
    <>
      <td className="border-l border-line px-3 py-1.5 text-right text-ink-2">{formatPercentage(fidelity)}</td>
      <td className="px-3 py-1.5 text-right text-ink-2">{formatPercentage(limit)}</td>
      <td className={`px-3 py-1.5 text-right font-medium ${gap !== null && gap < 0 ? 'text-danger' : 'text-ink'}`}>
        {formatPoints(gap)}
      </td>
    </>
  )
}

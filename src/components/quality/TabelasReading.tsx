import type { ParsedPlanilha, PlanilhaBlock } from '../../data/parsePlanilha'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
import { formatCount } from '../dashboard/format'

/** Como as abas foram ligadas: para cada tabela, os códigos usados, quantas categorias foram lidas e as lojas. */
export function TabelasReading({ data }: { data: ParsedPlanilha }) {
  const rows = data.tabelas
    .map((tabela) => ({
      label: tabelaDisplayLabel(tabela.name),
      fidelity: data.blocks.fidelidade.find((block) => block.tabela === tabela.name),
      limit: data.blocks.limite.find((block) => block.tabela === tabela.name),
      stores: data.stores.filter((store) => store.tabela === tabela.name).map((store) => store.storeCode),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Tabelas encontradas</h3>
      <p className="mt-1 text-sm text-muted">
        A aba LOJAS diz, pelos códigos, qual tabela de Fidelidade combina com qual de Limite.
      </p>
      <div className="mt-4 overflow-x-auto rounded-md border border-line">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-subtle text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Tabela</th>
              <th className="px-3 py-2 font-medium">Fidelidade</th>
              <th className="px-3 py-2 font-medium">Limite</th>
              <th className="px-3 py-2 font-medium">Lojas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 whitespace-nowrap text-ink">{row.label}</td>
                <td className="px-3 py-2 whitespace-nowrap text-ink-2">{describeBlock(row.fidelity)}</td>
                <td className="px-3 py-2 whitespace-nowrap text-ink-2">{describeBlock(row.limit)}</td>
                <td className="px-3 py-2 text-ink-2">
                  {row.stores.length > 0 ? row.stores.join(', ') : <span className="text-warn">nenhuma</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function describeBlock(block: PlanilhaBlock | undefined) {
  if (!block) return <span className="text-warn">não encontrada</span>
  return (
    <>
      {block.code} <span className="text-muted">({formatCount(block.rows.length)} categorias)</span>
    </>
  )
}

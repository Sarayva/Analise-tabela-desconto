import { useStoreOverridesStore } from '../../state/useStoreOverridesStore'
import type { StoreAssignmentProblem } from '../../validation/findStoreAssignmentProblems'

interface StoreAssignmentAlertProps {
  problems: StoreAssignmentProblem[]
  availableTabelas: string[]
}

/**
 * Alerta de erro (não um aviso neutro): uma loja atribuída à tabela errada
 * afeta diretamente o cálculo de GAP daquela cidade/tabela. Permite corrigir
 * na hora, escolhendo a tabela certa — a correção fica só nesta análise, os
 * arquivos originais nunca são alterados.
 */
export function StoreAssignmentAlert({ problems, availableTabelas }: StoreAssignmentAlertProps) {
  const overrides = useStoreOverridesStore((state) => state.overrides)
  const setOverride = useStoreOverridesStore((state) => state.setOverride)
  const clearOverride = useStoreOverridesStore((state) => state.clearOverride)

  const correctedEntries = Object.entries(overrides)

  if (problems.length === 0 && correctedEntries.length === 0) return null

  return (
    <div className="flex flex-col gap-4">
      {problems.length > 0 && (
        <div className="rounded-lg border border-danger-line bg-danger-soft p-5">
          <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-danger">
            <span aria-hidden="true">⚠</span>
            {problems.length === 1
              ? '1 loja com tabela de desconto incorreta'
              : `${problems.length} lojas com tabela de desconto incorreta`}
          </h3>
          <p className="mt-1 text-sm text-ink-2">
            Uma loja deve estar em uma tabela só. As tabelas riscadas não deveriam ter a loja: escolha a certa na última
            coluna. A correção vale só neste painel, a planilha original não é alterada.
          </p>

          <div className="mt-3 overflow-x-auto rounded-md border border-danger-line bg-surface">
            <table className="min-w-full divide-y divide-danger-line text-left text-sm">
              <thead className="bg-subtle">
                <tr>
                  <th className="px-3 py-2 font-medium text-ink-2">Loja</th>
                  <th className="px-3 py-2 font-medium text-ink-2">Cidade real</th>
                  <th className="px-3 py-2 font-medium text-ink-2">Atribuída a</th>
                  <th className="px-3 py-2 font-medium text-ink-2">Tabela correta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-danger-line">
                {problems.map((problem) => {
                  const likelyCorrectTabelas = problem.assignedTabelas.filter(
                    (tabela) => !problem.incorrectTabelas.includes(tabela),
                  )
                  const suggestedTabela = likelyCorrectTabelas.length === 1 ? likelyCorrectTabelas[0] : null

                  return (
                    <tr key={problem.storeCode}>
                      <td className="px-3 py-2 text-ink-2">
                        {problem.storeCode} — {problem.storeName}
                      </td>
                      <td className="px-3 py-2 text-ink-2">
                        {problem.expectedCity ?? (
                          <span className="text-warn">não consta na lista oficial</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-ink-2">
                        {problem.assignedTabelas.map((tabela, index) => (
                          <span key={tabela}>
                            {index > 0 && ', '}
                            {problem.incorrectTabelas.includes(tabela) ? (
                              <span className="text-danger line-through decoration-2" title="Essa tabela não deveria ter essa loja">
                                {tabela}
                              </span>
                            ) : (
                              tabela
                            )}
                          </span>
                        ))}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Tabela correta da loja ${problem.storeCode}`}
                            defaultValue=""
                            onChange={(event) => {
                              if (event.target.value) setOverride(problem.storeCode, event.target.value)
                            }}
                            className="rounded-md border border-line-strong bg-surface px-2 py-1 text-sm text-ink-2"
                          >
                            <option value="" disabled>
                              Selecionar...
                            </option>
                            {availableTabelas.map((tabela) => (
                              <option key={tabela} value={tabela}>
                                {tabela}
                              </option>
                            ))}
                          </select>
                          {suggestedTabela && (
                            <button
                              type="button"
                              onClick={() => setOverride(problem.storeCode, suggestedTabela)}
                              className="whitespace-nowrap text-xs link"
                            >
                              Usar "{suggestedTabela}"
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {correctedEntries.length > 0 && (
        <div className="rounded-lg border border-ok-line bg-ok-soft p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-ok">
            <span aria-hidden="true">✓</span>
            {correctedEntries.length === 1
              ? '1 loja corrigida por você'
              : `${correctedEntries.length} lojas corrigidas por você`}
          </h3>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {correctedEntries.map(([code, tabela]) => (
              <li key={code} className="flex items-center justify-between border-b border-ok-line py-1">
                <span className="text-ink-2">
                  Loja {code} → <span className="font-medium">{tabela}</span>
                </span>
                <button
                  type="button"
                  onClick={() => clearOverride(Number(code))}
                  className="text-xs text-ok hover:underline"
                >
                  Desfazer
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

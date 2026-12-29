import type { IncompleteCategory } from './analyzeMissingCategories'
import { compareTabelas } from './tabelaDisplayLabel'

/** Uma categoria a preencher numa tabela. */
export interface MissingTarget {
  categoryCode: number
  tabela: string
}

export interface MissingSides {
  fidelity: boolean
  limit: boolean
}

export function findMissingSides({ fidelity, limit }: IncompleteCategory, tabela: string): MissingSides {
  return { fidelity: fidelity.missingIn.includes(tabela), limit: limit.missingIn.includes(tabela) }
}

/** Tabelas em que a categoria falta, na Fidelidade, no Limite ou nos dois. */
export function listTabelasToFill({ fidelity, limit }: IncompleteCategory): string[] {
  return Array.from(new Set([...fidelity.missingIn, ...limit.missingIn])).sort(compareTabelas)
}

/** Outras tabelas em que falta exatamente o mesmo, e que por isso podem receber os mesmos valores. */
export function listTabelasMissingSame(category: IncompleteCategory, tabela: string): string[] {
  const sides = findMissingSides(category, tabela)
  return listTabelasToFill(category).filter((candidate) => {
    const candidateSides = findMissingSides(category, candidate)
    return candidate !== tabela && candidateSides.fidelity === sides.fidelity && candidateSides.limit === sides.limit
  })
}

/** Tudo o que falta preencher, na ordem da lista; com `tabela`, só o que falta nela. */
export function listMissingTargets(categories: IncompleteCategory[], tabela: string | null): MissingTarget[] {
  return categories.flatMap((category) =>
    listTabelasToFill(category)
      .filter((candidate) => tabela === null || candidate === tabela)
      .map((candidate) => ({ categoryCode: category.code, tabela: candidate })),
  )
}

/** O próximo a preencher depois de `current`, voltando ao começo da lista no fim; `null` quando não sobra nada. */
export function findNextTarget(
  targets: MissingTarget[],
  current: MissingTarget,
  filledTabelas: string[],
): MissingTarget | null {
  const position = targets.findIndex(
    ({ categoryCode, tabela }) => categoryCode === current.categoryCode && tabela === current.tabela,
  )
  const inOrder = [...targets.slice(position + 1), ...targets.slice(0, position + 1)]
  return (
    inOrder.find(
      ({ categoryCode, tabela }) => categoryCode !== current.categoryCode || !filledTabelas.includes(tabela),
    ) ?? null
  )
}

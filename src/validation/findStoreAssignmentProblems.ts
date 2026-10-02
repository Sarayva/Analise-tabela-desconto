import { OUT_OF_TOWN_CITIES } from '../config/outOfTownCities'
import { citiesMatch } from '../domain/citiesMatch'
import type { StoreAssignment, StoreDirectoryEntry } from '../domain/types'

export interface StoreAssignmentProblem {
  storeCode: number
  storeName: string
  /** Cidade real da loja, segundo a lista oficial. `null` se o código não consta na lista. */
  expectedCity: string | null
  /** Todas as tabelas às quais essa loja está atribuída nos arquivos de desconto (Fidelidade + Limite combinados). */
  assignedTabelas: string[]
  /** Dentre `assignedTabelas`, as que claramente não deveriam ter essa loja. */
  incorrectTabelas: string[]
}

/**
 * Cruza as atribuições de loja extraídas dos arquivos de desconto com a
 * lista oficial de lojas (código -> cidade real) para apontar SÓ os casos
 * que realmente afetam o cálculo — não qualquer ruído na tabela auxiliar.
 *
 * Pra uma das 10 "cidades de fora", a tabela usada na análise é sempre a
 * própria cidade (ver `resolveStoreTabelas.ts`), não importa o que estiver
 * na tabela auxiliar dos arquivos — então uma loja de Sarandi que também
 * aparece (por engano) numa aba de Maringá não é reportada aqui: o dado
 * usado na análise já está certo, não tem nada pra corrigir.
 *
 * Já pra Maringá (5 sub-tabelas possíveis), a atribuição da tabela auxiliar
 * é a ÚNICA forma de saber qual sub-tabela vale pra cada loja — aí sim uma
 * loja ausente de todas as sub-tabelas de Maringá, ou presente em mais de
 * uma, muda o resultado e precisa da escolha do usuário.
 */
export function findStoreAssignmentProblems(
  assignments: StoreAssignment[],
  directory: StoreDirectoryEntry[],
): StoreAssignmentProblem[] {
  const directoryByCode = new Map(directory.map((entry) => [entry.code, entry]))

  const tabelasByCode = new Map<number, { storeName: string; tabelas: Set<string> }>()
  for (const assignment of assignments) {
    const entry = tabelasByCode.get(assignment.storeCode) ?? { storeName: assignment.storeName, tabelas: new Set<string>() }
    entry.tabelas.add(assignment.tabela)
    tabelasByCode.set(assignment.storeCode, entry)
  }

  const problems: StoreAssignmentProblem[] = []

  for (const [storeCode, { storeName, tabelas }] of tabelasByCode) {
    const assignedTabelas = Array.from(tabelas).sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const directoryEntry = directoryByCode.get(storeCode)
    const expectedCity = directoryEntry?.city ?? null
    const resolvedStoreName = directoryEntry?.label ?? storeName

    if (expectedCity === null) {
      // Código fora da lista oficial: não dá pra saber a cidade real, mas
      // aparecer em mais de uma tabela já é ambíguo por si só.
      if (assignedTabelas.length > 1) {
        problems.push({ storeCode, storeName: resolvedStoreName, expectedCity, assignedTabelas, incorrectTabelas: [] })
      }
      continue
    }

    const knownCity = OUT_OF_TOWN_CITIES.find((city) => citiesMatch(city, expectedCity))

    if (knownCity) {
      // Cidade de fora: a tabela usada na análise é sempre essa cidade, então
      // nada que apareça na tabela auxiliar pode mudar o resultado — nunca é
      // um problema que precise de ação.
      continue
    }

    // Maringá (ou outra cidade sem uma das 10 tabelas conhecidas): aqui a
    // atribuição da tabela auxiliar é o que decide a análise de verdade.
    const incorrectTabelas = assignedTabelas.filter((tabela) =>
      OUT_OF_TOWN_CITIES.some((city) => citiesMatch(city, tabela)),
    )
    const candidateTabelas = assignedTabelas.filter((tabela) => !incorrectTabelas.includes(tabela))

    if (incorrectTabelas.length > 0 || candidateTabelas.length > 1 || candidateTabelas.length === 0) {
      problems.push({ storeCode, storeName: resolvedStoreName, expectedCity, assignedTabelas, incorrectTabelas })
    }
  }

  return problems.sort((a, b) => a.storeCode - b.storeCode)
}

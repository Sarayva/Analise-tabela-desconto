import { OUT_OF_TOWN_CITIES } from '../config/outOfTownCities'
import { citiesMatch } from './citiesMatch'
import type { StoreAssignment, StoreDirectoryEntry } from './types'

export interface StoreTabela {
  storeCode: number
  storeName: string
  /** Cidade real da loja, segundo a lista oficial (`nome-lojas.txt`). */
  city: string
  /**
   * Tabela de desconto (mesmo valor usado em `DiscountRecord.city`) que se
   * aplica a essa loja. `null` quando não é possível determinar — loja de
   * Maringá sem atribuição encontrada nos arquivos de desconto.
   */
  tabela: string | null
}

/**
 * Resolve, para cada loja da lista oficial, qual tabela de desconto se
 * aplica a ela. Para as 10 "cidades de fora", a tabela é a própria cidade —
 * não há ambiguidade, nem depende da tabela auxiliar extraída dos arquivos.
 * Para Maringá (5 sub-tabelas), usa a atribuição loja→tabela extraída dos
 * arquivos de desconto (já com as correções manuais do usuário aplicadas).
 */
export function resolveStoreTabelas(
  directory: StoreDirectoryEntry[],
  assignments: StoreAssignment[],
): StoreTabela[] {
  const tabelaByCode = new Map(assignments.map((assignment) => [assignment.storeCode, assignment.tabela]))

  return directory.map((entry) => {
    const knownCity = OUT_OF_TOWN_CITIES.find((city) => citiesMatch(city, entry.city))
    const tabela = knownCity ?? tabelaByCode.get(entry.code) ?? null
    return { storeCode: entry.code, storeName: entry.label, city: entry.city, tabela }
  })
}

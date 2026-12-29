import { normalizeCityName } from '../domain/normalizeCityName'
import type { Tabela } from '../domain/resolveTabelas'
import type { StoreTabela } from '../domain/types'

export interface TabelaProblems {
  /** Escritas de forma diferente nas abas. Não afeta a análise, que usa o código. */
  withDifferentNames: Tabela[]
  /** Só na aba FIDELIDADE ou só na LIMITE: nenhuma categoria delas tem GAP. */
  withoutPair: Tabela[]
  /** Nenhuma loja da aba LOJAS usa os dois códigos da tabela. */
  withoutStore: Tabela[]
  /** Os códigos da loja não levam a nenhuma tabela, então ela fica fora da análise. */
  storesWithoutTabela: StoreTabela[]
}

/** Confere se as três abas da planilha se encaixam. Só aponta: a correção é na planilha. */
export function findTabelaProblems(tabelas: Tabela[], stores: StoreTabela[]): TabelaProblems {
  const usedTabelas = new Set(stores.map((store) => store.tabela))
  const isPaired = ({ fidelityCode, limitCode }: Tabela) => fidelityCode !== null && limitCode !== null

  return {
    withDifferentNames: tabelas.filter(({ titles }) => {
      const names = [titles.fidelity, titles.limit, titles.stores].filter((title) => title !== null)
      return new Set(names.map(normalizeCityName)).size > 1
    }),
    withoutPair: tabelas.filter((tabela) => !isPaired(tabela)),
    withoutStore: tabelas.filter((tabela) => isPaired(tabela) && !usedTabelas.has(tabela.name)),
    storesWithoutTabela: stores.filter((store) => store.tabela === null),
  }
}

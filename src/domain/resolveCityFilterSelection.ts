import type { StoreTabela } from './resolveStoreTabelas'

/**
 * Estado dos três níveis do filtro de cidade: a cidade oficial escolhida, a
 * loja escolhida dentro dela, e a tabela de desconto efetivamente usada pra
 * filtrar os registros (`DiscountRecord.city`). `city` fica `null` quando a
 * cidade tem lojas em mais de uma tabela e nenhuma loja específica foi
 * escolhida ainda — não dá pra combinar tabelas com descontos diferentes
 * (ex.: Maringá tem Flex, Prime...) num filtro só.
 */
export interface CityFilterSelection {
  city: string | null
  realCity: string | null
  storeCode: number | null
}

export const NO_CITY_SELECTION: CityFilterSelection = { city: null, realCity: null, storeCode: null }

/**
 * Escolha de uma cidade oficial (sem loja específica ainda). Se a cidade só
 * tem uma loja, já resolve a tabela dela (equivalente a escolher a loja
 * também). Se as lojas da cidade estão todas na mesma tabela (ex.: Sarandi,
 * mesmo tendo várias lojas), também resolve direto — só fica em aberto
 * quando a cidade tem lojas em tabelas diferentes (Maringá).
 */
export function selectByCity(realCity: string, storeTabelas: StoreTabela[]): CityFilterSelection {
  const stores = storeTabelas.filter((store) => store.city === realCity)

  if (stores.length === 1) {
    return { city: stores[0].tabela, realCity, storeCode: stores[0].storeCode }
  }

  const distinctTabelas = Array.from(
    new Set(stores.map((store) => store.tabela).filter((tabela): tabela is string => tabela !== null)),
  )

  return { city: distinctTabelas.length === 1 ? distinctTabelas[0] : null, realCity, storeCode: null }
}

/** Escolha de uma loja específica — resolve direto a tabela e a cidade dela. */
export function selectByStore(storeCode: number, storeTabelas: StoreTabela[]): CityFilterSelection {
  const store = storeTabelas.find((candidate) => candidate.storeCode === storeCode)
  if (!store) return NO_CITY_SELECTION
  return { city: store.tabela, realCity: store.city, storeCode: store.storeCode }
}

/**
 * Atalho direto por tabela (ex.: clique numa linha do Ranking de cidades ou
 * da Matriz, que trabalham no nível de tabela, não de loja). Tenta
 * reconstituir a cidade oficial e a loja correspondentes pra manter os três
 * campos do filtro coerentes entre si — só resolve a loja também quando a
 * tabela pertence a uma única loja.
 */
export function selectByTabela(tabela: string, storeTabelas: StoreTabela[]): CityFilterSelection {
  const storesInTabela = storeTabelas.filter((store) => store.tabela === tabela)
  if (storesInTabela.length === 0) return { city: tabela, realCity: null, storeCode: null }
  if (storesInTabela.length === 1) {
    return { city: tabela, realCity: storesInTabela[0].city, storeCode: storesInTabela[0].storeCode }
  }
  return { city: tabela, realCity: storesInTabela[0].city, storeCode: null }
}

import { STORE_NAMES } from '../config/storeNames'
import { MARINGA_TABELAS, OUT_OF_TOWN_CITIES } from '../config/tabelas'
import { normalizeCityName } from './normalizeCityName'
import { isOutOfTownTabela } from './tabelaDisplayLabel'
import type { StoreRow, StoreTabela } from './types'

/** Título de uma tabela numa das abas de desconto: "2225 - LOANDA". */
export interface TabelaTitle {
  code: number
  title: string
}

/** Uma tabela de desconto: o par Fidelidade + Limite que vale para um grupo de lojas. */
export interface Tabela {
  /** Nome usado em todo o painel (`DiscountRecord.city`). */
  name: string
  /** `null` quando a tabela só existe na aba LIMITE. */
  fidelityCode: number | null
  /** `null` quando a tabela só existe na aba FIDELIDADE. */
  limitCode: number | null
  /** Como a tabela está escrita em cada aba, para conferência. `null` onde ela não aparece. */
  titles: { fidelity: string | null; limit: string | null; stores: string | null }
}

export interface ResolvedTabelas {
  tabelas: Tabela[]
  stores: StoreTabela[]
  repeatedStoreCodes: number[]
}

/**
 * Liga cada tabela de Fidelidade à de Limite e às lojas. Quem manda são os
 * códigos da aba LOJAS, não os nomes: um erro de digitação no título ("LOANA")
 * não separa os dois lados da mesma tabela.
 *
 * Um código errado numa loja não pode ligar tabelas trocadas em silêncio: vale
 * o par usado por mais lojas, e a loja que não bate fica sem tabela, para
 * aparecer na conferência.
 */
export function resolveTabelas(
  fidelityTitles: TabelaTitle[],
  limitTitles: TabelaTitle[],
  storeRows: StoreRow[],
): ResolvedTabelas {
  const pendingFidelity = new Map(fidelityTitles.map(({ code, title }) => [code, title]))
  const pendingLimit = new Map(limitTitles.map(({ code, title }) => [code, title]))
  const usedNames = new Set<string>()
  const tabelas: Tabela[] = []

  function addTabela(fidelityCode: number | null, limitCode: number | null, storesTitle: string | null) {
    const fidelity = fidelityCode === null ? null : (pendingFidelity.get(fidelityCode) ?? null)
    const limit = limitCode === null ? null : (pendingLimit.get(limitCode) ?? null)
    const baseName = canonicalTabelaName(storesTitle ?? fidelity ?? limit ?? '')
    const name = usedNames.has(baseName) ? `${baseName} (${fidelityCode ?? limitCode})` : baseName

    usedNames.add(name)
    if (fidelityCode !== null) pendingFidelity.delete(fidelityCode)
    if (limitCode !== null) pendingLimit.delete(limitCode)
    tabelas.push({ name, fidelityCode, limitCode, titles: { fidelity, limit, stores: storesTitle } })
  }

  for (const pair of countPairs(storeRows)) {
    if (pendingFidelity.has(pair.fidelityCode) && pendingLimit.has(pair.limitCode)) {
      addTabela(pair.fidelityCode, pair.limitCode, pair.tabelaName)
    }
  }

  // Tabelas que nenhuma loja usa: o nome é a única pista de que são um par.
  for (const [fidelityCode, title] of Array.from(pendingFidelity)) {
    const sameName = Array.from(pendingLimit).find(
      ([, limitTitle]) => canonicalTabelaName(limitTitle) === canonicalTabelaName(title),
    )
    addTabela(fidelityCode, sameName?.[0] ?? null, null)
  }
  for (const limitCode of Array.from(pendingLimit.keys())) addTabela(null, limitCode, null)

  return { tabelas, ...resolveStores(storeRows, tabelas) }
}

/** Pares de códigos da aba LOJAS, do mais usado para o menos usado. */
function countPairs(storeRows: StoreRow[]): StoreRow[] {
  const pairs = new Map<string, { row: StoreRow; count: number }>()
  for (const row of storeRows) {
    const key = pairKey(row.fidelityCode, row.limitCode)
    const pair = pairs.get(key)
    if (pair) pair.count += 1
    else pairs.set(key, { row, count: 1 })
  }
  return Array.from(pairs.values())
    .sort((a, b) => b.count - a.count)
    .map(({ row }) => row)
}

function pairKey(fidelityCode: number | null, limitCode: number | null): string {
  return `${fidelityCode}|${limitCode}`
}

function resolveStores(storeRows: StoreRow[], tabelas: Tabela[]): Omit<ResolvedTabelas, 'tabelas'> {
  const nameByPair = new Map(tabelas.map((tabela) => [pairKey(tabela.fidelityCode, tabela.limitCode), tabela.name]))
  const stores = new Map<number, StoreTabela>()
  const repeated = new Set<number>()

  for (const { storeCode, storeName, tabelaName, fidelityCode, limitCode } of storeRows) {
    if (stores.has(storeCode)) {
      repeated.add(storeCode)
      continue
    }
    const tabela = nameByPair.get(pairKey(fidelityCode, limitCode)) ?? null
    const cityTabela = tabela ?? canonicalTabelaName(tabelaName)
    stores.set(storeCode, {
      storeCode,
      storeName: storeName ?? STORE_NAMES[storeCode] ?? 'nome não cadastrado',
      city: isOutOfTownTabela(cityTabela) ? cityTabela : 'Maringá',
      tabela,
    })
  }

  return { stores: Array.from(stores.values()), repeatedStoreCodes: Array.from(repeated) }
}

/** Nome da tabela no painel: "PAIÇANDU" vira "Paiçandu" e "FLEX MARINGA" vira "Flex". */
export function canonicalTabelaName(rawName: string): string {
  const normalized = normalizeCityName(rawName)
  const withoutMaringa = normalized.replace(/ maringa$/, '')

  const known =
    OUT_OF_TOWN_CITIES.find((city) => normalizeCityName(city) === normalized) ??
    MARINGA_TABELAS.find((tabela) => normalizeCityName(tabela) === withoutMaringa)
  return known ?? toTitleCase(rawName)
}

function toTitleCase(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('pt-BR')
    .replace(/(^|\s)(\S)/g, (_, space: string, letter: string) => space + letter.toLocaleUpperCase('pt-BR'))
}

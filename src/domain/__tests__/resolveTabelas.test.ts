import { describe, expect, it } from 'vitest'
import { canonicalTabelaName, resolveTabelas } from '../resolveTabelas'
import type { StoreRow } from '../types'

const store = (storeCode: number, tabelaName: string, fidelityCode: number, limitCode: number): StoreRow => ({
  storeCode,
  storeName: null,
  tabelaName,
  fidelityCode,
  limitCode,
})

const FIDELITY = [
  { code: 10, title: 'SARANDI' },
  { code: 20, title: 'PRIME MARINGA' },
]
const LIMIT = [
  { code: 11, title: 'SARANDI' },
  { code: 21, title: 'PRIME MARINGA' },
]

describe('resolveTabelas', () => {
  it('uma loja com código errado fica sem tabela, sem trocar a das outras', () => {
    const { tabelas, stores } = resolveTabelas(FIDELITY, LIMIT, [
      store(8, 'SARANDI', 10, 21),
      store(31, 'SARANDI', 10, 11),
      store(36, 'SARANDI', 10, 11),
      store(3, 'PRIME MARINGA', 20, 21),
    ])

    expect(tabelas.map(({ name, fidelityCode, limitCode }) => [name, fidelityCode, limitCode])).toEqual([
      ['Sarandi', 10, 11],
      ['Prime', 20, 21],
    ])
    expect(stores.map(({ storeCode, tabela }) => [storeCode, tabela])).toEqual([
      [8, null],
      [31, 'Sarandi'],
      [36, 'Sarandi'],
      [3, 'Prime'],
    ])
    expect(stores[0].city).toBe('Sarandi')
    expect(stores[3].city).toBe('Maringá')
  })

  it('liga pelo nome as tabelas que nenhuma loja usa', () => {
    const { tabelas } = resolveTabelas(FIDELITY, LIMIT, [store(3, 'PRIME MARINGA', 20, 21)])
    expect(tabelas[1]).toMatchObject({ name: 'Sarandi', fidelityCode: 10, limitCode: 11, titles: { stores: null } })
  })

  it('mantém uma tabela que só existe de um lado', () => {
    const { tabelas } = resolveTabelas(FIDELITY, [LIMIT[1]], [store(3, 'PRIME MARINGA', 20, 21)])
    expect(tabelas[1]).toMatchObject({ name: 'Sarandi', fidelityCode: 10, limitCode: null })
  })

  it('não mistura duas tabelas com o mesmo nome', () => {
    const { tabelas } = resolveTabelas(
      [...FIDELITY, { code: 30, title: 'SARANDI' }],
      [...LIMIT, { code: 31, title: 'SARANDI' }],
      [store(8, 'SARANDI', 10, 11), store(31, 'SARANDI', 30, 31), store(3, 'PRIME MARINGA', 20, 21)],
    )
    expect(tabelas.map(({ name }) => name)).toEqual(['Sarandi', 'Sarandi (30)', 'Prime'])
  })

  it('usa a primeira linha de uma loja repetida e avisa', () => {
    const { stores, repeatedStoreCodes } = resolveTabelas(FIDELITY, LIMIT, [
      store(8, 'SARANDI', 10, 11),
      store(8, 'PRIME MARINGA', 20, 21),
    ])
    expect(stores).toHaveLength(1)
    expect(stores[0].tabela).toBe('Sarandi')
    expect(repeatedStoreCodes).toEqual([8])
  })
})

describe('canonicalTabelaName', () => {
  it('usa a mesma grafia dos ajustes já salvos no navegador', () => {
    expect(canonicalTabelaName('PAIÇANDU')).toBe('Paiçandu')
    expect(canonicalTabelaName('PARANAVAÍ')).toBe('Paranavai')
    expect(canonicalTabelaName(' TERRA  BOA ')).toBe('Terra Boa')
  })

  it('tira o "MARINGA" das tabelas de Maringá', () => {
    expect(canonicalTabelaName('FLEX MARINGA')).toBe('Flex')
    expect(canonicalTabelaName('INAUGURAÇÃO')).toBe('Inauguração')
  })

  it('trata um nome novo como uma cidade nova', () => {
    expect(canonicalTabelaName('CAMPO MOURÃO')).toBe('Campo Mourão')
  })
})

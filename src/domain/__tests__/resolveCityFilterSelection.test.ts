import { describe, expect, it } from 'vitest'
import { selectByCity, selectByStore, selectByTabela } from '../resolveCityFilterSelection'
import type { StoreTabela } from '../resolveStoreTabelas'

const loanda: StoreTabela = { storeCode: 55, storeName: 'LOANDA', city: 'Loanda', tabela: 'Loanda' }
const sarandi1: StoreTabela = { storeCode: 8, storeName: 'SARANDI', city: 'Sarandi', tabela: 'Sarandi' }
const sarandi2: StoreTabela = { storeCode: 31, storeName: 'SARANDI 2', city: 'Sarandi', tabela: 'Sarandi' }
const cerroAzul: StoreTabela = { storeCode: 2, storeName: 'CERRO AZUL', city: 'Maringá', tabela: 'Flex' }
const borbaGato: StoreTabela = { storeCode: 3, storeName: 'BORBA GATO', city: 'Maringá', tabela: 'Prime' }
const semTabela: StoreTabela = { storeCode: 45, storeName: 'CAMPO MOURÃO', city: 'Campo Mourão', tabela: null }

const storeTabelas = [loanda, sarandi1, sarandi2, cerroAzul, borbaGato, semTabela]

describe('selectByCity', () => {
  it('resolve direto quando a cidade só tem uma loja', () => {
    expect(selectByCity('Loanda', storeTabelas)).toEqual({ city: 'Loanda', realCity: 'Loanda', storeCode: 55 })
  })

  it('resolve direto quando a cidade tem várias lojas mas todas na mesma tabela', () => {
    expect(selectByCity('Sarandi', storeTabelas)).toEqual({ city: 'Sarandi', realCity: 'Sarandi', storeCode: null })
  })

  it('fica em aberto (city: null) quando a cidade tem lojas em tabelas diferentes', () => {
    expect(selectByCity('Maringá', storeTabelas)).toEqual({ city: null, realCity: 'Maringá', storeCode: null })
  })

  it('mesmo sem tabela resolvida, auto-seleciona a única loja da cidade (regra é sempre auto-selecionar quando só há uma)', () => {
    expect(selectByCity('Campo Mourão', storeTabelas)).toEqual({
      city: null,
      realCity: 'Campo Mourão',
      storeCode: 45,
    })
  })
})

describe('selectByStore', () => {
  it('resolve a tabela e a cidade da loja escolhida', () => {
    expect(selectByStore(2, storeTabelas)).toEqual({ city: 'Flex', realCity: 'Maringá', storeCode: 2 })
  })

  it('retorna seleção vazia para um código de loja desconhecido', () => {
    expect(selectByStore(999, storeTabelas)).toEqual({ city: null, realCity: null, storeCode: null })
  })
})

describe('selectByTabela', () => {
  it('resolve a loja também quando só uma loja está naquela tabela', () => {
    expect(selectByTabela('Flex', storeTabelas)).toEqual({ city: 'Flex', realCity: 'Maringá', storeCode: 2 })
  })

  it('resolve a cidade mas deixa a loja em aberto quando várias lojas dividem a tabela', () => {
    expect(selectByTabela('Sarandi', storeTabelas)).toEqual({ city: 'Sarandi', realCity: 'Sarandi', storeCode: null })
  })

  it('mantém a tabela mesmo sem nenhuma loja resolvida pra ela', () => {
    expect(selectByTabela('Tabela Desconhecida', storeTabelas)).toEqual({
      city: 'Tabela Desconhecida',
      realCity: null,
      storeCode: null,
    })
  })
})

import { describe, expect, it } from 'vitest'
import { resolveStoreTabelas } from '../resolveStoreTabelas'
import type { StoreAssignment, StoreDirectoryEntry } from '../types'

describe('resolveStoreTabelas', () => {
  it('resolve a tabela pela própria cidade, para uma das 10 cidades de fora', () => {
    const directory: StoreDirectoryEntry[] = [{ code: 55, label: 'LOANDA', city: 'Loanda' }]

    const result = resolveStoreTabelas(directory, [])

    expect(result).toEqual([{ storeCode: 55, storeName: 'LOANDA', city: 'Loanda', tabela: 'Loanda' }])
  })

  it('resolve a tabela de cidade de fora mesmo com grafia diferente (acento, forma abreviada)', () => {
    const directory: StoreDirectoryEntry[] = [
      { code: 56, label: 'PARANAVAI', city: 'Paranavaí' },
      { code: 49, label: 'JANDAIA DO SUL', city: 'Jandaia do Sul' },
    ]

    const result = resolveStoreTabelas(directory, [])

    expect(result).toEqual([
      { storeCode: 56, storeName: 'PARANAVAI', city: 'Paranavaí', tabela: 'Paranavai' },
      { storeCode: 49, storeName: 'JANDAIA DO SUL', city: 'Jandaia do Sul', tabela: 'Jandaia' },
    ])
  })

  it('resolve a tabela de loja de Maringá pela atribuição extraída dos arquivos de desconto', () => {
    const directory: StoreDirectoryEntry[] = [{ code: 2, label: 'CERRO AZUL', city: 'Maringá' }]
    const assignments: StoreAssignment[] = [{ storeCode: 2, storeName: 'CERRO AZUL', tabela: 'Maringá 1' }]

    const result = resolveStoreTabelas(directory, assignments)

    expect(result).toEqual([{ storeCode: 2, storeName: 'CERRO AZUL', city: 'Maringá', tabela: 'Maringá 1' }])
  })

  it('retorna tabela null para loja de Maringá sem atribuição encontrada', () => {
    const directory: StoreDirectoryEntry[] = [{ code: 2, label: 'CERRO AZUL', city: 'Maringá' }]

    const result = resolveStoreTabelas(directory, [])

    expect(result).toEqual([{ storeCode: 2, storeName: 'CERRO AZUL', city: 'Maringá', tabela: null }])
  })

  it('usa a atribuição já corrigida (override aplicado antes de chamar esta função)', () => {
    const directory: StoreDirectoryEntry[] = [{ code: 2, label: 'CERRO AZUL', city: 'Maringá' }]
    const assignments: StoreAssignment[] = [{ storeCode: 2, storeName: 'CERRO AZUL', tabela: 'Maringá 3' }]

    const result = resolveStoreTabelas(directory, assignments)

    expect(result[0].tabela).toBe('Maringá 3')
  })
})

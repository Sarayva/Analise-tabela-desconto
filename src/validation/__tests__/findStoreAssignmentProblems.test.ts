import { describe, expect, it } from 'vitest'
import { findStoreAssignmentProblems } from '../findStoreAssignmentProblems'
import type { StoreAssignment, StoreDirectoryEntry } from '../../domain/types'

const directory: StoreDirectoryEntry[] = [
  { code: 8, label: 'SARANDI', city: 'Sarandi' },
  { code: 36, label: 'SARANDI 3 DRIVE', city: 'Sarandi' },
  { code: 44, label: 'SARANDI 5 MARANGONI', city: 'Sarandi' },
  { code: 16, label: 'PAIÇANDU 1', city: 'Paiçandu' },
  { code: 47, label: 'PAIÇANDU 2 CANCAO', city: 'Paiçandu' },
  { code: 4, label: 'FARMACIAS SAO PAULO', city: 'Maringá' },
  { code: 9, label: 'PRACA', city: 'Maringá' },
]

describe('findStoreAssignmentProblems', () => {
  it('não aponta nada quando a loja está numa única tabela que bate com a lista oficial', () => {
    const assignments: StoreAssignment[] = [{ storeCode: 8, storeName: 'X', tabela: 'Sarandi' }]
    expect(findStoreAssignmentProblems(assignments, directory)).toEqual([])
  })

  // Para uma das 10 cidades de fora, a análise sempre usa a própria cidade como
  // tabela (resolveStoreTabelas.ts) — o que estiver na tabela auxiliar dos
  // arquivos nunca muda esse resultado, então não há nada pra corrigir aqui,
  // mesmo que a loja apareça (por engano) em outra aba também.
  it('NÃO aponta uma loja de cidade de fora que também aparece (por engano) numa tabela de Maringá — o dado usado na análise já está certo', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 36, storeName: 'X', tabela: 'Sarandi' },
      { storeCode: 36, storeName: 'X', tabela: 'Popular' },
    ]

    expect(findStoreAssignmentProblems(assignments, directory)).toEqual([])
  })

  it('NÃO aponta uma loja de cidade de fora mesmo que a única atribuição encontrada seja de outra tabela — a cidade oficial já resolve sozinha', () => {
    const assignments: StoreAssignment[] = [{ storeCode: 47, storeName: 'X', tabela: 'Popular Plus' }]
    expect(findStoreAssignmentProblems(assignments, directory)).toEqual([])
  })

  it('usa o nome da lista oficial, não o nome genérico da tabela auxiliar do arquivo de desconto', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 4, storeName: 'FARMACIAS SAO PAULO LTDA.', tabela: 'Popular' },
      { storeCode: 4, storeName: 'FARMACIAS SAO PAULO LTDA.', tabela: 'Sarandi' },
    ]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.storeName).toBe('FARMACIAS SAO PAULO')
  })

  it('usa o nome vindo do arquivo de desconto quando o código não está na lista oficial', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 999, storeName: 'FARMACIAS SAO PAULO LTDA.', tabela: 'Loanda' },
      { storeCode: 999, storeName: 'FARMACIAS SAO PAULO LTDA.', tabela: 'Marialva' },
    ]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.storeName).toBe('FARMACIAS SAO PAULO LTDA.')
  })

  // Maringá tem 5 sub-tabelas possíveis — aqui a tabela auxiliar é a ÚNICA
  // forma de saber qual vale pra cada loja, então essa atribuição importa de
  // verdade e precisa ser confirmada pelo usuário quando está ambígua ou errada.
  it('aponta uma loja de Maringá que só aparece numa tabela de cidade de fora — caso real: lojas 9/10/50, sem nenhuma sub-tabela válida', () => {
    const assignments: StoreAssignment[] = [{ storeCode: 9, storeName: 'X', tabela: 'Terra Boa' }]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.expectedCity).toBe('Maringá')
    expect(problem.assignedTabelas).toEqual(['Terra Boa'])
    expect(problem.incorrectTabelas).toEqual(['Terra Boa'])
  })

  it('para loja de Maringá, não sabe qual das sub-tabelas é a certa, mas identifica atribuição a cidade "de fora" como erro', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 4, storeName: 'X', tabela: 'Popular' },
      { storeCode: 4, storeName: 'X', tabela: 'Sarandi' },
    ]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.expectedCity).toBe('Maringá')
    expect(problem.incorrectTabelas).toEqual(['Sarandi'])
  })

  it('aponta ambiguidade quando a loja de Maringá está em duas sub-tabelas diferentes, nenhuma delas de cidade de fora', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 4, storeName: 'X', tabela: 'Flex' },
      { storeCode: 4, storeName: 'X', tabela: 'Prime' },
    ]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.assignedTabelas).toEqual(['Flex', 'Prime'])
    expect(problem.incorrectTabelas).toEqual([])
  })

  it('quando o código não está na lista oficial, ainda aponta ambiguidade de múltiplas tabelas, sem apontar qual é a errada', () => {
    const assignments: StoreAssignment[] = [
      { storeCode: 999, storeName: 'X', tabela: 'Loanda' },
      { storeCode: 999, storeName: 'X', tabela: 'Marialva' },
    ]

    const [problem] = findStoreAssignmentProblems(assignments, directory)

    expect(problem.expectedCity).toBeNull()
    expect(problem.assignedTabelas).toEqual(['Loanda', 'Marialva'])
    expect(problem.incorrectTabelas).toEqual([])
  })

  it('não relata nada quando o código não está na lista e há só uma tabela atribuída', () => {
    const assignments: StoreAssignment[] = [{ storeCode: 999, storeName: 'X', tabela: 'Loanda' }]
    expect(findStoreAssignmentProblems(assignments, directory)).toEqual([])
  })

  it('não aponta falso positivo quando a cidade da lista oficial só difere por acento (ex.: Paranavaí x Paranavai)', () => {
    const directoryWithAccent: StoreDirectoryEntry[] = [{ code: 56, label: 'PARANAVAÍ', city: 'Paranavaí' }]
    const assignments: StoreAssignment[] = [{ storeCode: 56, storeName: 'X', tabela: 'Paranavai' }]

    expect(findStoreAssignmentProblems(assignments, directoryWithAccent)).toEqual([])
  })

  it('não aponta falso positivo quando a lista oficial usa o nome completo da cidade (ex.: "Jandaia do Sul" x "Jandaia")', () => {
    const directoryWithFullName: StoreDirectoryEntry[] = [
      { code: 49, label: 'JANDAIA DO SUL', city: 'Jandaia do Sul' },
    ]
    const assignments: StoreAssignment[] = [{ storeCode: 49, storeName: 'X', tabela: 'Jandaia' }]

    expect(findStoreAssignmentProblems(assignments, directoryWithFullName)).toEqual([])
  })
})

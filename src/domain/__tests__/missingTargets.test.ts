import { describe, expect, it } from 'vitest'
import type { IncompleteCategory } from '../analyzeMissingCategories'
import { findMissingSides, findNextTarget, listMissingTargets, listTabelasMissingSame } from '../missingTargets'

const category = (code: number, fidelityMissing: string[], limitMissing: string[]): IncompleteCategory => ({
  code,
  description: `CATEGORIA ${code}`,
  fidelity: { presentIn: [], missingIn: fidelityMissing },
  limit: { presentIn: [], missingIn: limitMissing },
})

const first = category(1, ['Loanda', 'Sarandi'], ['Jandaia', 'Loanda', 'Sarandi'])
const second = category(2, [], ['Loanda'])

describe('findMissingSides', () => {
  it('diz qual lado falta na tabela', () => {
    expect(findMissingSides(first, 'Loanda')).toEqual({ fidelity: true, limit: true })
    expect(findMissingSides(first, 'Jandaia')).toEqual({ fidelity: false, limit: true })
  })
})

describe('listTabelasMissingSame', () => {
  it('só traz as tabelas em que faltam os mesmos lados', () => {
    expect(listTabelasMissingSame(first, 'Loanda')).toEqual(['Sarandi'])
    expect(listTabelasMissingSame(first, 'Jandaia')).toEqual([])
  })
})

describe('listMissingTargets', () => {
  it('lista cada tabela de cada categoria, ou só a tabela pedida', () => {
    expect(listMissingTargets([first, second], null)).toEqual([
      { categoryCode: 1, tabela: 'Jandaia' },
      { categoryCode: 1, tabela: 'Loanda' },
      { categoryCode: 1, tabela: 'Sarandi' },
      { categoryCode: 2, tabela: 'Loanda' },
    ])
    expect(listMissingTargets([first, second], 'Sarandi')).toEqual([{ categoryCode: 1, tabela: 'Sarandi' }])
  })
})

describe('findNextTarget', () => {
  const targets = listMissingTargets([first, second], null)

  it('pula as tabelas que acabaram de ser preenchidas', () => {
    expect(findNextTarget(targets, targets[1], ['Loanda', 'Sarandi'])).toEqual({ categoryCode: 2, tabela: 'Loanda' })
  })

  it('volta ao começo depois da última', () => {
    expect(findNextTarget(targets, targets[3], ['Loanda'])).toEqual({ categoryCode: 1, tabela: 'Jandaia' })
  })

  it('devolve null quando não sobra nada', () => {
    expect(findNextTarget([targets[3]], targets[3], ['Loanda'])).toBeNull()
  })
})

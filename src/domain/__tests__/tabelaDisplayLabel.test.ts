import { describe, expect, it } from 'vitest'
import { tabelaDisplayLabel } from '../tabelaDisplayLabel'

describe('tabelaDisplayLabel', () => {
  it('retorna o próprio nome para uma das 10 cidades de fora', () => {
    expect(tabelaDisplayLabel('Loanda')).toBe('Loanda')
    expect(tabelaDisplayLabel('Jandaia')).toBe('Jandaia')
  })

  it('prefixa com "Maringá — " para uma tabela interna de Maringá', () => {
    expect(tabelaDisplayLabel('Flex')).toBe('Maringá — Flex')
    expect(tabelaDisplayLabel('Popular Plus')).toBe('Maringá — Popular Plus')
  })
})

describe('tabela que o painel ainda não conhece', () => {
  it('aparece como cidade, sem ser atribuída a Maringá', () => {
    expect(tabelaDisplayLabel('Campo Mourão')).toBe('Campo Mourão')
  })
})

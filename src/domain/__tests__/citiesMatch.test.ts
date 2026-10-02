import { describe, expect, it } from 'vitest'
import { citiesMatch } from '../citiesMatch'

describe('citiesMatch', () => {
  it('reconhece nomes idênticos', () => {
    expect(citiesMatch('Loanda', 'Loanda')).toBe(true)
  })

  it('ignora diferenças de acento e caixa', () => {
    expect(citiesMatch('Paranavaí', 'paranavai')).toBe(true)
    expect(citiesMatch('MARINGÁ', 'maringa')).toBe(true)
  })

  it('ignora espaços extras e duplicados', () => {
    expect(citiesMatch('  Jandaia   do  Sul ', 'Jandaia do Sul')).toBe(true)
  })

  it('reconhece forma completa x abreviada nos dois sentidos', () => {
    expect(citiesMatch('Jandaia do Sul', 'Jandaia')).toBe(true)
    expect(citiesMatch('Jandaia', 'Jandaia do Sul')).toBe(true)
  })

  it('não casa prefixo que não é uma palavra inteira', () => {
    expect(citiesMatch('Mar', 'Maringá')).toBe(false)
    expect(citiesMatch('Maringá', 'Mar')).toBe(false)
  })

  it('não casa cidades diferentes', () => {
    expect(citiesMatch('Loanda', 'Sarandi')).toBe(false)
  })

  it('trata duas strings vazias como iguais (comportamento atual; os chamadores não passam vazio)', () => {
    expect(citiesMatch('', '')).toBe(true)
    expect(citiesMatch('', 'Loanda')).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { APP_SCREENS, findScreenOfSection } from '../useNavigationStore'

describe('APP_SCREENS', () => {
  it('não repete nenhuma seção entre as telas', () => {
    const ids = APP_SCREENS.flatMap((screen) => screen.sections.map((section) => section.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('findScreenOfSection', () => {
  it('encontra a tela de cada aba', () => {
    expect(findScreenOfSection('resumo').id).toBe('resumo')
    expect(findScreenOfSection('matriz').id).toBe('comparar')
    expect(findScreenOfSection('ajuste-em-massa').id).toBe('corrigir')
    expect(findScreenOfSection('conferencia').id).toBe('corrigir')
    expect(findScreenOfSection('upload').id).toBe('dados')
  })
})

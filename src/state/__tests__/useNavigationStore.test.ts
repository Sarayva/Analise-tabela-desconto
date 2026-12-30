import { beforeEach, describe, expect, it } from 'vitest'
import { useFilterStore } from '../useFilterStore'
import { useNavigationStore } from '../useNavigationStore'

const goTo = useNavigationStore.getState().setActiveSection
const filters = () => useFilterStore.getState()

describe('filtro de situação ao trocar de tela', () => {
  beforeEach(() => {
    filters().reset()
    useNavigationStore.setState({ activeSection: 'resumo' })
  })

  it('é levado do Resumo para Corrigir e fica entre as abas de lá', () => {
    filters().setSituation('inconsistencia')
    goTo('tabela-detalhada')
    goTo('conferencia')
    goTo('tabela-detalhada')
    expect(filters().situation).toBe('inconsistencia')
  })

  it('sai ao deixar Corrigir, e os outros filtros ficam', () => {
    goTo('tabela-detalhada')
    filters().setSituation('inconsistencia')
    filters().setCategoryCode(418)
    goTo('resumo')
    expect(filters()).toMatchObject({ situation: null, categoryCode: 418 })
  })

  it('abre o que falta corrigir sem filtro de situação, e só daquela vez', () => {
    filters().setSituation('regular')
    useNavigationStore.getState().openPendingCorrections()
    expect(useNavigationStore.getState()).toMatchObject({ activeSection: 'tabela-detalhada', startsWithPending: true })
    expect(filters().situation).toBeNull()

    goTo('conferencia')
    expect(useNavigationStore.getState().startsWithPending).toBe(false)
  })

  it('não muda entre Resumo e Comparar', () => {
    filters().setSituation('regular')
    goTo('ranking-cidades')
    expect(filters().situation).toBe('regular')
  })
})

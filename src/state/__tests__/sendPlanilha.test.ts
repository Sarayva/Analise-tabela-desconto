import { beforeEach, describe, expect, it, vi } from 'vitest'
import { planilhaFile, samplePlanilha } from '../../data/__tests__/planilhaFixture'
import { sendPlanilha } from '../sendPlanilha'
import { useFilterStore } from '../useFilterStore'
import { useNavigationStore } from '../useNavigationStore'

vi.mock('../../data/savedPlanilha', () => ({
  savePlanilha: async () => undefined,
  deleteSavedPlanilha: async () => undefined,
}))

const section = () => useNavigationStore.getState().activeSection

describe('sendPlanilha', () => {
  beforeEach(() => {
    useNavigationStore.setState({ activeSection: 'upload' })
    useFilterStore.getState().reset()
    useFilterStore.getState().setCategoryCode(418)
  })

  it('abre o Resumo sem os filtros da planilha anterior', async () => {
    await sendPlanilha(planilhaFile())
    expect(section()).toBe('resumo')
    expect(useFilterStore.getState().categoryCode).toBeNull()
  })

  it('continua em Dados, sem mexer nos filtros, quando o arquivo é inválido', async () => {
    await sendPlanilha(planilhaFile(samplePlanilha().slice(0, 1)))
    expect(section()).toBe('upload')
    expect(useFilterStore.getState().categoryCode).toBe(418)
  })

  it('não tira o usuário de outra tela aberta durante a leitura', async () => {
    const sending = sendPlanilha(planilhaFile())
    useNavigationStore.setState({ activeSection: 'matriz' })
    await sending
    expect(section()).toBe('matriz')
  })
})

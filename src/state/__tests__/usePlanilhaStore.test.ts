import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fidelitySheet, planilhaFile, samplePlanilha } from '../../data/__tests__/planilhaFixture'
import type { SavedPlanilha } from '../../data/savedPlanilha'
import { restoreSession } from '../restoreSession'
import { useAdjustmentsStore } from '../useAdjustmentsStore'
import { useNavigationStore } from '../useNavigationStore'
import { usePlanilhaStore } from '../usePlanilhaStore'

const browser = vi.hoisted(() => ({ saved: null as unknown, failOnSave: false, failOnLoad: false }))

vi.mock('../../data/savedPlanilha', () => ({
  savePlanilha: async (file: File, uploadedAt: string) => {
    if (browser.failOnSave) throw new Error('sem espaço')
    browser.saved = { file, uploadedAt } satisfies SavedPlanilha
  },
  loadSavedPlanilha: async () => {
    if (browser.failOnLoad) throw new Error('bloqueado')
    return browser.saved
  },
  deleteSavedPlanilha: async () => {
    browser.saved = null
  },
}))

const invalidFile = () => planilhaFile(samplePlanilha().slice(0, 2), 'errada.xlsx')
const store = () => usePlanilhaStore.getState()

/** Simula fechar e abrir a página: a memória se perde, o que está salvo no navegador fica. */
function reopenPage() {
  usePlanilhaStore.setState(usePlanilhaStore.getInitialState(), true)
  useNavigationStore.setState(useNavigationStore.getInitialState(), true)
}

describe('usePlanilhaStore', () => {
  beforeEach(() => {
    Object.assign(browser, { saved: null, failOnSave: false, failOnLoad: false })
    useAdjustmentsStore.setState({ adjustments: {} })
    reopenPage()
  })

  it('recupera a planilha salva com a data do envio original e abre no Resumo', async () => {
    await store().loadFile(planilhaFile())
    const uploadedAt = store().planilha?.uploadedAt
    expect(uploadedAt).toBeDefined()

    reopenPage()
    await restoreSession()

    expect(store().planilha).toMatchObject({ uploadedAt, isSaved: true })
    expect(store().planilha?.file.name).toBe('TABELAS.xlsx')
    expect(store().isRestoring).toBe(false)
    expect(useNavigationStore.getState().activeSection).toBe('resumo')
  })

  it('fica na tela de envio quando não há nada salvo', async () => {
    await restoreSession()
    expect(store().planilha).toBeNull()
    expect(useNavigationStore.getState().activeSection).toBe('upload')
  })

  it('mantém a planilha em uso e a salva quando o arquivo novo é inválido', async () => {
    await store().loadFile(planilhaFile())
    await store().loadFile(invalidFile())

    expect(store().error?.code).toBe('aba_ausente')
    expect(store().planilha?.file.name).toBe('TABELAS.xlsx')

    reopenPage()
    await restoreSession()
    expect(store().planilha?.file.name).toBe('TABELAS.xlsx')
  })

  it('analisa mesmo sem conseguir salvar, e não deixa a versão antiga para trás', async () => {
    await store().loadFile(planilhaFile())
    browser.failOnSave = true
    await store().loadFile(planilhaFile(samplePlanilha(), 'NOVA.xlsx'))
    expect(store().planilha).toMatchObject({ isSaved: false })

    reopenPage()
    await restoreSession()
    expect(store().planilha).toBeNull()
  })

  it('informa quando o navegador não permite ler o que foi salvo', async () => {
    browser.failOnLoad = true
    await restoreSession()
    expect(store()).toMatchObject({ restoreFailed: true, isRestoring: false })
  })

  it('limpa a planilha da tela e do navegador', async () => {
    await store().loadFile(planilhaFile())
    await store().clearFile()
    expect(store().planilha).toBeNull()
    expect(browser.saved).toBeNull()
  })

  it('esquece os ajustes que a planilha nova já traz', async () => {
    useAdjustmentsStore.setState({
      adjustments: { 'Loanda::418': { fidelity: 12, limit: null }, 'Flex::418': { fidelity: 10, limit: null } },
    })
    const [, limit, stores] = samplePlanilha()
    const corrected = fidelitySheet([
      { title: '2225 - LOANDA', rows: [[418, 'ANALGESICO', 12, 12]] },
      { title: '2446 - FLEX MARINGA', rows: [[418, 'ANALGESICO', 15, 15]] },
    ])
    await store().loadFile(planilhaFile([corrected, limit, stores]))

    expect(useAdjustmentsStore.getState().adjustments).toEqual({ 'Flex::418': { fidelity: 10, limit: null } })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SavedUpload } from '../../data/savedUploads'
import type { SourceFile } from '../../domain/types'
import { restoreSession } from '../restoreSession'
import { useNavigationStore } from '../useNavigationStore'
import { useUploadStore } from '../useUploadStore'

const saved = vi.hoisted(() => ({ uploads: new Map<string, unknown>(), failOnSave: false, failOnLoad: false }))

vi.mock('../../data/savedUploads', () => ({
  saveUpload: async (source: SourceFile, files: File[], uploadedAt: string) => {
    if (saved.failOnSave) throw new Error('sem espaço')
    saved.uploads.set(source, { files, uploadedAt } satisfies SavedUpload)
  },
  loadSavedUpload: async (source: SourceFile) => {
    if (saved.failOnLoad) throw new Error('bloqueado')
    return saved.uploads.get(source) ?? null
  },
  deleteSavedUpload: async (source: SourceFile) => {
    saved.uploads.delete(source)
  },
}))

const fidelityFile = (percentage = 17) =>
  new File([`Cidade,Codigo,Categoria,Fidelidade\nLoanda,418,ANALGESICO,${percentage}\n`], 'fidelidade.csv')
const limitFile = () => new File(['Cidade,Codigo,Categoria,Limite\nLoanda,418,ANALGESICO,20\n'], 'limite.csv')
const invalidFile = () => new File(['Cidade,Codigo\nLoanda,418\n'], 'errado.csv')

const store = () => useUploadStore.getState()

/** Simula fechar e abrir a página: a memória se perde, o que está salvo no navegador fica. */
function reopenPage() {
  useUploadStore.setState(useUploadStore.getInitialState(), true)
  useNavigationStore.setState(useNavigationStore.getInitialState(), true)
}

describe('useUploadStore', () => {
  beforeEach(() => {
    saved.uploads.clear()
    saved.failOnSave = false
    saved.failOnLoad = false
    reopenPage()
  })

  it('recupera as planilhas salvas com a data do envio original e abre na Visão geral', async () => {
    await store().loadFile('fidelidade', [fidelityFile()])
    await store().loadFile('limite', [limitFile()])
    const { uploadedAt } = store().fidelidade
    expect(uploadedAt).not.toBeNull()

    reopenPage()
    await restoreSession()

    expect(store().fidelidade).toMatchObject({ status: 'pronto', fileNames: ['fidelidade.csv'], uploadedAt, isSaved: true })
    expect(store().fidelidade.result?.entries[0].percentage).toBe(17)
    expect(store().limite.status).toBe('pronto')
    expect(store().isRestoring).toBe(false)
    expect(useNavigationStore.getState().activeSection).toBe('visao-geral')
  })

  it('continua na tela de envio quando só uma das planilhas está salva', async () => {
    await store().loadFile('fidelidade', [fidelityFile()])
    reopenPage()
    await restoreSession()

    expect(store().fidelidade.status).toBe('pronto')
    expect(store().limite.status).toBe('vazio')
    expect(useNavigationStore.getState().activeSection).toBe('upload')
  })

  it('substitui a planilha salva quando uma nova é enviada', async () => {
    await store().loadFile('fidelidade', [fidelityFile(17)])
    await store().loadFile('fidelidade', [fidelityFile(12)])
    reopenPage()
    await restoreSession()

    expect(store().fidelidade.result?.entries.map((entry) => entry.percentage)).toEqual([12])
  })

  it('não troca a planilha salva por um arquivo inválido', async () => {
    await store().loadFile('fidelidade', [fidelityFile()])
    await store().loadFile('fidelidade', [invalidFile()])
    expect(store().fidelidade.status).toBe('erro')

    reopenPage()
    await restoreSession()
    expect(store().fidelidade.fileNames).toEqual(['fidelidade.csv'])
  })

  it('analisa mesmo sem conseguir salvar, e não deixa a versão antiga para trás', async () => {
    await store().loadFile('fidelidade', [fidelityFile(17)])
    saved.failOnSave = true
    await store().loadFile('fidelidade', [fidelityFile(12)])
    expect(store().fidelidade).toMatchObject({ status: 'pronto', isSaved: false })

    reopenPage()
    await restoreSession()
    expect(store().fidelidade.status).toBe('vazio')
  })

  it('informa quando o navegador não permite ler o que foi salvo', async () => {
    saved.failOnLoad = true
    await restoreSession()

    expect(store()).toMatchObject({ restoreFailed: true, isRestoring: false })
  })

  it('limpa as planilhas da tela e do navegador', async () => {
    await store().loadFile('fidelidade', [fidelityFile()])
    await store().loadFile('limite', [limitFile()])
    await store().clearFiles()

    expect(store().fidelidade.status).toBe('vazio')
    expect(store().limite.status).toBe('vazio')
    expect(saved.uploads.size).toBe(0)
  })
})

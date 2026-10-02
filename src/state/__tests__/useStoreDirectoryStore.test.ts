import { beforeEach, describe, expect, it } from 'vitest'
import { useStoreDirectoryStore } from '../useStoreDirectoryStore'

const VALID_LIST = '055 - LOANDA - Loanda\n'

function textFile(content: string, name: string): File {
  return new File([content], name, { type: 'text/plain' })
}

describe('useStoreDirectoryStore', () => {
  beforeEach(() => {
    useStoreDirectoryStore.setState({ status: 'vazio', fileName: null, entries: [], uploadedAt: null, error: null })
  })

  it('salva a base e registra a data do upload quando o arquivo é válido', async () => {
    await useStoreDirectoryStore.getState().loadFile(textFile(VALID_LIST, 'lojas.txt'))

    const state = useStoreDirectoryStore.getState()
    expect(state.status).toBe('pronto')
    expect(state.entries).toHaveLength(1)
    expect(state.uploadedAt).not.toBeNull()
    expect(state.error).toBeNull()
  })

  it('mantém a base e a data anteriores quando o novo arquivo é inválido', async () => {
    await useStoreDirectoryStore.getState().loadFile(textFile(VALID_LIST, 'lojas.txt'))
    const before = useStoreDirectoryStore.getState()

    await useStoreDirectoryStore.getState().loadFile(textFile(VALID_LIST, 'lojas.csv'))

    const after = useStoreDirectoryStore.getState()
    expect(after.status).toBe('erro')
    expect(after.fileName).toBe('lojas.csv')
    expect(after.error?.code).toBe('extensao_invalida')
    expect(after.entries).toEqual(before.entries)
    expect(after.uploadedAt).toBe(before.uploadedAt)
  })

  it('fica sem base quando o primeiro arquivo enviado já é inválido', async () => {
    await useStoreDirectoryStore.getState().loadFile(textFile(VALID_LIST, 'lojas.csv'))

    const state = useStoreDirectoryStore.getState()
    expect(state.status).toBe('erro')
    expect(state.entries).toEqual([])
    expect(state.uploadedAt).toBeNull()
  })

  it('substitui a base inteira quando um novo arquivo válido é enviado', async () => {
    await useStoreDirectoryStore.getState().loadFile(textFile(VALID_LIST, 'lojas.txt'))
    await useStoreDirectoryStore.getState().loadFile(textFile('010 - SARANDI - Sarandi\n', 'lojas-novas.txt'))

    const state = useStoreDirectoryStore.getState()
    expect(state.entries).toHaveLength(1)
    expect(state.entries[0].city).toBe('Sarandi')
  })
})

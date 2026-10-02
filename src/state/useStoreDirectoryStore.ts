import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { loadStoreDirectory, type StoreDirectoryLoadError } from '../data/loadStoreDirectory'
import type { StoreDirectoryEntry } from '../domain/types'
import type { UploadSlotStatus } from './useUploadStore'

interface StoreDirectoryState {
  status: UploadSlotStatus
  fileName: string | null
  entries: StoreDirectoryEntry[]
  error: StoreDirectoryLoadError | null
  loadFile: (file: File) => Promise<void>
}

/**
 * A lista oficial de lojas (código/nome/cidade) é a base de referência da
 * análise, não um arquivo de uma sessão de upload — fica salva no navegador
 * (localStorage) e só muda quando o usuário sobe um novo arquivo na tela de
 * Configurações (ex.: ao abrir uma loja nova). Subir um arquivo novo
 * substitui a base inteira, não mescla.
 */
export const useStoreDirectoryStore = create<StoreDirectoryState>()(
  persist(
    (set) => ({
      status: 'vazio',
      fileName: null,
      entries: [],
      error: null,
      loadFile: async (file) => {
        set({ status: 'lendo', fileName: file.name, entries: [], error: null })

        const result = await loadStoreDirectory(file)

        set(
          result.ok
            ? { status: 'pronto', fileName: file.name, entries: result.value, error: null }
            : { status: 'erro', fileName: file.name, entries: [], error: result.error },
        )
      },
    }),
    { name: 'discount-analyzer-store-directory' },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { loadStoreDirectory, type StoreDirectoryLoadError } from '../data/loadStoreDirectory'
import type { StoreDirectoryEntry } from '../domain/types'
import type { UploadSlotStatus } from './useUploadStore'

interface StoreDirectoryState {
  /** Situação da última tentativa de upload — não da base salva, que sobrevive a uma tentativa com erro. */
  status: UploadSlotStatus
  /** Nome do arquivo da última tentativa de upload. */
  fileName: string | null
  entries: StoreDirectoryEntry[]
  /** Data/hora (ISO) do último upload bem-sucedido. Null em bases salvas antes de o upload ser datado. */
  uploadedAt: string | null
  error: StoreDirectoryLoadError | null
  loadFile: (file: File) => Promise<void>
}

/**
 * A lista oficial de lojas (código/nome/cidade) é a base de referência da
 * análise, não um arquivo de uma sessão de upload — fica salva no navegador
 * (localStorage) e só muda quando o usuário sobe um novo arquivo na tela de
 * Configurações (ex.: ao abrir uma loja nova). Subir um arquivo novo
 * substitui a base inteira, não mescla. Um arquivo inválido não substitui
 * nada: a base anterior continua valendo e só o erro é registrado.
 */
export const useStoreDirectoryStore = create<StoreDirectoryState>()(
  persist(
    (set) => ({
      status: 'vazio',
      fileName: null,
      entries: [],
      uploadedAt: null,
      error: null,
      loadFile: async (file) => {
        set({ status: 'lendo', fileName: file.name, error: null })

        const result = await loadStoreDirectory(file)

        set(
          result.ok
            ? {
                status: 'pronto',
                fileName: file.name,
                entries: result.value,
                uploadedAt: new Date().toISOString(),
                error: null,
              }
            : { status: 'erro', fileName: file.name, error: result.error },
        )
      },
    }),
    { name: 'discount-analyzer-store-directory' },
  ),
)

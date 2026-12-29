import { create } from 'zustand'
import { loadDiscountFile, type FileLoadError } from '../data/loadDiscountFile'
import type { ParsedFile } from '../data/parseDiscountFile'
import { deleteSavedUpload, loadSavedUpload, saveUpload } from '../data/savedUploads'
import type { SourceFile } from '../domain/types'

export type UploadSlotStatus = 'vazio' | 'lendo' | 'pronto' | 'erro'

export interface UploadSlot {
  status: UploadSlotStatus
  /** Nomes de todos os arquivos carregados nesse campo (pode ser mais de um, ex.: lojas de fora + Maringá). */
  fileNames: string[]
  result: ParsedFile | null
  error: FileLoadError | null
  /** Data/hora (ISO) do envio das planilhas em uso. Null enquanto não houver planilha válida. */
  uploadedAt: string | null
  /** Se as planilhas em uso estão guardadas no navegador e voltam sozinhas na próxima visita. */
  isSaved: boolean
}

interface UploadStoreState {
  fidelidade: UploadSlot
  limite: UploadSlot
  /** Verdadeiro na abertura do painel, enquanto as planilhas salvas são procuradas e lidas. */
  isRestoring: boolean
  /** O navegador não deixou ler as planilhas salvas (ex.: armazenamento bloqueado). */
  restoreFailed: boolean
  /** Um arquivo inválido não substitui as planilhas salvas: elas voltam na próxima abertura. */
  loadFile: (source: SourceFile, files: File[]) => Promise<void>
  restoreSavedFiles: () => Promise<void>
  /** Remove as planilhas da análise e do navegador. */
  clearFiles: () => Promise<void>
}

const SOURCES: SourceFile[] = ['fidelidade', 'limite']

const EMPTY_SLOT: UploadSlot = {
  status: 'vazio',
  fileNames: [],
  result: null,
  error: null,
  uploadedAt: null,
  isSaved: false,
}

export const useUploadStore = create<UploadStoreState>((set) => {
  const setSlot = (source: SourceFile, slot: UploadSlot) =>
    set((state) => ({ ...state, [source]: slot }))

  return {
    fidelidade: EMPTY_SLOT,
    limite: EMPTY_SLOT,
    isRestoring: false,
    restoreFailed: false,

    loadFile: async (source, files) => {
      const fileNames = files.map((file) => file.name)
      setSlot(source, { ...EMPTY_SLOT, status: 'lendo', fileNames })

      const result = await loadDiscountFile(files, source)
      if (!result.ok) {
        setSlot(source, { ...EMPTY_SLOT, status: 'erro', fileNames, error: result.error })
        return
      }

      const uploadedAt = new Date().toISOString()
      const isSaved = await trySaveUpload(source, files, uploadedAt)
      setSlot(source, { status: 'pronto', fileNames, result: result.value, error: null, uploadedAt, isSaved })
    },

    restoreSavedFiles: async () => {
      set({ isRestoring: true, restoreFailed: false })
      try {
        const slots = await Promise.all(SOURCES.map(restoreSlot))
        SOURCES.forEach((source, index) => setSlot(source, slots[index]))
      } catch {
        set({ restoreFailed: true })
      } finally {
        set({ isRestoring: false })
      }
    },

    clearFiles: async () => {
      await Promise.all(SOURCES.map(deleteSavedUpload))
      set({ fidelidade: EMPTY_SLOT, limite: EMPTY_SLOT })
    },
  }
})

async function restoreSlot(source: SourceFile): Promise<UploadSlot> {
  const saved = await loadSavedUpload(source)
  if (!saved) return EMPTY_SLOT

  const fileNames = saved.files.map((file) => file.name)
  const result = await loadDiscountFile(saved.files, source)
  return result.ok
    ? {
        status: 'pronto',
        fileNames,
        result: result.value,
        error: null,
        uploadedAt: saved.uploadedAt,
        isSaved: true,
      }
    : { ...EMPTY_SLOT, status: 'erro', fileNames, error: result.error }
}

/**
 * Não conseguir salvar não impede a análise — a tela avisa que será preciso
 * enviar de novo. A versão anterior é apagada para a próxima abertura não
 * trazer de volta planilhas mais antigas do que as que o usuário acabou de usar.
 */
async function trySaveUpload(source: SourceFile, files: File[], uploadedAt: string): Promise<boolean> {
  try {
    await saveUpload(source, files, uploadedAt)
    return true
  } catch {
    await deleteSavedUpload(source).catch(() => undefined)
    return false
  }
}

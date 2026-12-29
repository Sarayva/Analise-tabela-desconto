import { create } from 'zustand'
import { loadPlanilha, type PlanilhaLoadError } from '../data/loadPlanilha'
import type { ParsedPlanilha } from '../data/parsePlanilha'
import { deleteSavedPlanilha, loadSavedPlanilha, savePlanilha } from '../data/savedPlanilha'
import { buildDiscountRecords } from '../domain/buildDiscountRecords'
import { joinDiscountEntries } from '../domain/joinDiscountEntries'
import { useAdjustmentsStore } from './useAdjustmentsStore'

/** A planilha em análise. */
export interface LoadedPlanilha {
  /** O arquivo como foi enviado: a exportação altera uma cópia dele. */
  file: File
  data: ParsedPlanilha
  /** Data/hora (ISO) do envio. */
  uploadedAt: string
  /** Se está guardada no navegador e volta sozinha na próxima visita. */
  isSaved: boolean
}

interface PlanilhaStoreState {
  planilha: LoadedPlanilha | null
  isReading: boolean
  /** Por que o último arquivo enviado não pôde ser usado. A planilha anterior, se houver, continua em análise. */
  error: PlanilhaLoadError | null
  /** Verdadeiro na abertura do painel, enquanto a planilha salva é procurada e lida. */
  isRestoring: boolean
  /** O navegador não deixou ler a planilha salva (ex.: armazenamento bloqueado). */
  restoreFailed: boolean
  /** Devolve se o arquivo pôde ser usado. */
  loadFile: (file: File) => Promise<boolean>
  restoreSavedFile: () => Promise<void>
  /** Remove a planilha da análise e do navegador. */
  clearFile: () => Promise<void>
}

export const usePlanilhaStore = create<PlanilhaStoreState>((set) => ({
  planilha: null,
  isReading: false,
  error: null,
  isRestoring: false,
  restoreFailed: false,

  loadFile: async (file) => {
    set({ isReading: true, error: null })

    const result = await loadPlanilha(file)
    if (!result.ok) {
      set({ isReading: false, error: result.error })
      return false
    }

    const { entries } = result.value
    useAdjustmentsStore
      .getState()
      .discardApplied(buildDiscountRecords(joinDiscountEntries(entries.fidelidade, entries.limite)))

    const uploadedAt = new Date().toISOString()
    const isSaved = await trySavePlanilha(file, uploadedAt)
    set({ isReading: false, restoreFailed: false, planilha: { file, data: result.value, uploadedAt, isSaved } })
    return true
  },

  restoreSavedFile: async () => {
    set({ isRestoring: true, restoreFailed: false })
    try {
      const saved = await loadSavedPlanilha()
      if (!saved) return
      const result = await loadPlanilha(saved.file)
      set(result.ok ? { planilha: { ...saved, data: result.value, isSaved: true } } : { error: result.error })
    } catch {
      set({ restoreFailed: true })
    } finally {
      set({ isRestoring: false })
    }
  },

  clearFile: async () => {
    await deleteSavedPlanilha()
    set({ planilha: null, error: null })
  },
}))

/**
 * Não conseguir salvar não impede a análise — a tela avisa que será preciso
 * enviar de novo. A versão anterior é apagada para a próxima abertura não
 * trazer de volta uma planilha mais antiga do que a que acabou de ser usada.
 */
async function trySavePlanilha(file: File, uploadedAt: string): Promise<boolean> {
  try {
    await savePlanilha(file, uploadedAt)
    return true
  } catch {
    await deleteSavedPlanilha().catch(() => undefined)
    return false
  }
}

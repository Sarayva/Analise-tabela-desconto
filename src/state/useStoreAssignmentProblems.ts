import { useMemo } from 'react'
import { applyStoreOverrides } from '../domain/applyStoreOverrides'
import { findStoreAssignmentProblems, type StoreAssignmentProblem } from '../validation/findStoreAssignmentProblems'
import { useAnalysisData } from './useAnalysisData'
import { useStoreDirectoryStore } from './useStoreDirectoryStore'
import { useStoreOverridesStore } from './useStoreOverridesStore'

/** Lojas em tabela de desconto errada ou ambígua que o usuário ainda não corrigiu. Vazio sem a lista de lojas, que é a referência. */
export function useStoreAssignmentProblems(): StoreAssignmentProblem[] {
  const { storeAssignments } = useAnalysisData()
  const directory = useStoreDirectoryStore((state) => state.entries)
  const overrides = useStoreOverridesStore((state) => state.overrides)

  return useMemo(() => {
    if (storeAssignments.length === 0 || directory.length === 0) return []
    return findStoreAssignmentProblems(applyStoreOverrides(storeAssignments, overrides), directory)
  }, [storeAssignments, overrides, directory])
}

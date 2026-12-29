import { useNavigationStore } from '../../state/useNavigationStore'
import { useStoreAssignmentProblems } from '../../state/useStoreAssignmentProblems'
import { useUploadStore } from '../../state/useUploadStore'
import { SavedFilesNotice } from './SavedFilesNotice'
import { SpreadsheetCard } from './SpreadsheetCard'
import { StoreListCard } from './StoreListCard'

/** Só o envio dos três arquivos. O resultado da leitura e as correções ficam em Corrigir → Conferência. */
export function UploadScreen() {
  return (
    <div className="flex flex-col gap-6">
      <StoreProblemsNotice />
      <div className="grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <SpreadsheetCard source="fidelidade" />
        <SpreadsheetCard source="limite" />
        <StoreListCard />
      </div>
      <SavedFilesNotice />
    </div>
  )
}

/** Uma loja na tabela errada muda o resultado da análise, então o envio não pode passar em silêncio. */
function StoreProblemsNotice() {
  const isAnalysisReady = useUploadStore(
    (state) => state.fidelidade.status === 'pronto' && state.limite.status === 'pronto',
  )
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const { length: count } = useStoreAssignmentProblems()

  if (!isAnalysisReady || count === 0) return null

  return (
    <p className="text-sm text-danger">
      <span aria-hidden="true">⚠ </span>
      {count === 1
        ? '1 loja está com a tabela de desconto incorreta.'
        : `${count} lojas estão com a tabela de desconto incorreta.`}{' '}
      <button type="button" onClick={() => setActiveSection('conferencia')} className="link">
        Conferir e corrigir
      </button>
    </p>
  )
}

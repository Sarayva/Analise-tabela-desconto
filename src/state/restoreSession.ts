import { useNavigationStore } from './useNavigationStore'
import { usePlanilhaStore } from './usePlanilhaStore'

/** Na abertura do painel, recupera a planilha salva e, se ela estiver em condições de análise, abre direto no Resumo. */
export async function restoreSession(): Promise<void> {
  await usePlanilhaStore.getState().restoreSavedFile()

  const { activeSection, setActiveSection } = useNavigationStore.getState()
  if (usePlanilhaStore.getState().planilha && activeSection === 'upload') setActiveSection('resumo')
}

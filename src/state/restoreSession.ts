import { useNavigationStore } from './useNavigationStore'
import { useUploadStore } from './useUploadStore'

/** Na abertura do painel, recupera as planilhas salvas e, se a análise já estiver completa, abre direto na Visão geral. */
export async function restoreSession(): Promise<void> {
  await useUploadStore.getState().restoreSavedFiles()

  const { fidelidade, limite } = useUploadStore.getState()
  const { activeSection, setActiveSection } = useNavigationStore.getState()
  if (fidelidade.status === 'pronto' && limite.status === 'pronto' && activeSection === 'upload') {
    setActiveSection('visao-geral')
  }
}

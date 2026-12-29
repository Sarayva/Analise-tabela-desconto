import { useFilterStore } from './useFilterStore'
import { HOME_SECTION, useNavigationStore } from './useNavigationStore'
import { usePlanilhaStore } from './usePlanilhaStore'

/**
 * Troca a planilha em análise e abre o Resumo já com os dados novos, sem os
 * filtros da anterior. Se o arquivo não puder ser usado, continua na tela
 * Dados, que mostra o motivo.
 */
export async function sendPlanilha(file: File): Promise<void> {
  const wasLoaded = await usePlanilhaStore.getState().loadFile(file)
  if (!wasLoaded) return

  useFilterStore.getState().reset()
  // Quem saiu da tela Dados durante a leitura não é tirado de onde está.
  const { activeSection, setActiveSection } = useNavigationStore.getState()
  if (activeSection === 'upload') setActiveSection(HOME_SECTION)
}

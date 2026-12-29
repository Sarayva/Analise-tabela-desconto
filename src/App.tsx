import { useLayoutEffect, useRef } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { Dashboard } from './components/dashboard/Dashboard'
import { NoDataPrompt } from './components/layout/NoDataPrompt'
import { ScreenHeader } from './components/layout/ScreenHeader'
import { UploadScreen } from './components/upload/UploadScreen'
import { useAnalysisData } from './state/useAnalysisData'
import { useNavigationStore } from './state/useNavigationStore'
import { useThemeStore } from './state/useThemeStore'
import { usePlanilhaStore } from './state/usePlanilhaStore'

function App() {
  const activeSection = useNavigationStore((state) => state.activeSection)
  const theme = useThemeStore((state) => state.theme)
  const isRestoring = usePlanilhaStore((state) => state.isRestoring)
  const { records } = useAnalysisData()
  const mainRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // A área de conteúdo é a mesma em todas as telas: sem isto, a próxima abriria já rolada.
  useLayoutEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [activeSection])

  return (
    <div className="flex h-screen bg-canvas text-ink">
      <Sidebar />

      <main ref={mainRef} className="relative flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-6 xl:max-w-[1440px] 2xl:max-w-[1800px]">
          {isRestoring ? (
            <p className="text-sm text-muted" role="status">
              Abrindo a última planilha...
            </p>
          ) : records && activeSection !== 'upload' ? (
            <Dashboard records={records} activeSection={activeSection} />
          ) : (
            <div className="flex flex-col gap-6">
              <ScreenHeader />
              {activeSection === 'upload' ? <UploadScreen /> : <NoDataPrompt />}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App

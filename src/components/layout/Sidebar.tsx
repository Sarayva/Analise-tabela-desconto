import logo from '../../assets/logo-para-fundo-escuro.png'
import { APP_SCREENS, findScreenOfSection, HOME_SECTION, useNavigationStore } from '../../state/useNavigationStore'
import { useThemeStore } from '../../state/useThemeStore'
import { ScreenIcon } from './ScreenIcon'

export function Sidebar() {
  const activeSection = useNavigationStore((state) => state.activeSection)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const activeScreen = findScreenOfSection(activeSection)

  return (
    <aside className="on-dark flex w-60 shrink-0 flex-col border-r border-white/10 bg-sidebar">
      <div className="px-5 pt-5 pb-7">
        {/* O PNG é quadrado com cerca de metade de margem vazia: recorta pelo centro. */}
        <button type="button" onClick={() => setActiveSection(HOME_SECTION)} title="Ir para o início" className="block">
          <img
            src={logo}
            alt="Farmácias São Paulo, ir para o início"
            className="-ml-2 aspect-[2100/1250] h-20 object-cover"
          />
        </button>
        <h1 className="mt-3 text-sm font-medium text-on-dark-2">Analisador de Descontos</h1>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3" aria-label="Menu principal">
        {APP_SCREENS.map((screen) => {
          const isActive = screen.id === activeScreen.id
          return (
            <button
              key={screen.id}
              type="button"
              onClick={() => setActiveSection(screen.sections[0].id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                isActive ? 'bg-white/10' : 'hover:bg-white/5'
              }`}
            >
              {isActive && <span className="absolute inset-y-2 left-0 w-1 rounded-r bg-brand" aria-hidden="true" />}
              <ScreenIcon
                screen={screen.id}
                className={`mt-px size-5 shrink-0 ${isActive ? 'text-brand' : 'text-on-dark-2'}`}
              />
              <span>
                <span className={`block text-sm text-on-dark ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {screen.label}
                </span>
                <span className="block text-xs text-on-dark-2">{screen.description}</span>
              </span>
            </button>
          )
        })}
      </nav>

      <div className="flex items-center justify-between px-5 py-4 text-xs text-on-dark-2">
        <button type="button" onClick={toggleTheme} className="hover:text-on-dark hover:underline">
          {theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
        </button>
        <span>v{__APP_VERSION__}</span>
      </div>
    </aside>
  )
}

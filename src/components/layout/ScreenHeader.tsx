import type { ReactNode } from 'react'
import { findScreenOfSection, HOME_SECTION, useNavigationStore } from '../../state/useNavigationStore'

interface ScreenHeaderProps {
  /** Ações da tela (ex.: exportar), alinhadas à direita do título. */
  actions?: ReactNode
  /** Linha de apoio ao lado do título (ex.: a data dos dados). */
  detail?: string
}

/** Título da tela atual, o botão para voltar ao início e, quando a tela tem mais de uma seção, as abas. */
export function ScreenHeader({ actions, detail }: ScreenHeaderProps) {
  const activeSection = useNavigationStore((state) => state.activeSection)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const screen = findScreenOfSection(activeSection)

  return (
    <div>
      <div className="flex min-h-9 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {activeSection !== HOME_SECTION && <HomeButton onClick={() => setActiveSection(HOME_SECTION)} />}
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-2xl font-bold tracking-tight text-ink">{screen.label}</h2>
            {detail && <p className="text-sm text-muted">{detail}</p>}
          </div>
        </div>
        {actions}
      </div>

      {screen.sections.length > 1 && (
        <nav className="mt-3 flex flex-wrap gap-6 border-b border-line" aria-label={`Seções de ${screen.label}`}>
          {screen.sections.map((section) => {
            const isActive = section.id === activeSection
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSection(section.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`-mb-px border-b-2 pb-2 text-sm font-medium ${
                  isActive ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {section.label}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}

function HomeButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-4"
      >
        <path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6" />
      </svg>
      Início
    </button>
  )
}

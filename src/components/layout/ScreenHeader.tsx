import type { ReactNode } from 'react'
import { findScreenOfSection, useNavigationStore } from '../../state/useNavigationStore'

interface ScreenHeaderProps {
  /** Ações da tela (ex.: exportar), alinhadas à direita do título. */
  actions?: ReactNode
  /** Linha de apoio ao lado do título (ex.: a data dos dados). */
  detail?: string
}

/** Título da tela atual e, quando ela tem mais de uma seção, as abas. */
export function ScreenHeader({ actions, detail }: ScreenHeaderProps) {
  const activeSection = useNavigationStore((state) => state.activeSection)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const screen = findScreenOfSection(activeSection)

  return (
    <div>
      <div className="flex min-h-9 items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-2xl font-bold tracking-tight text-ink">{screen.label}</h2>
          {detail && <p className="text-sm text-muted">{detail}</p>}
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

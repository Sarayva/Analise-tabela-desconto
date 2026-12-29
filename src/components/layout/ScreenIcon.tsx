import type { ReactNode } from 'react'
import type { AppScreen } from '../../state/useNavigationStore'

const PATHS: Record<AppScreen, ReactNode> = {
  resumo: <path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />,
  comparar: <path d="M5 20V10M12 20V4M19 20v-7" />,
  corrigir: <path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5" />,
  dados: (
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="2.8" />
      <path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" />
    </>
  ),
}

/** Ícone de cada tela do menu. Decorativo: o nome da tela vem sempre escrito ao lado. */
export function ScreenIcon({ screen, className }: { screen: AppScreen; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[screen]}
    </svg>
  )
}

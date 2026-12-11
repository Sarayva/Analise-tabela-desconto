import type { HistoryCapacity } from '../../domain/adjustmentHistory'
import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount } from './format'

interface HistoryCapacityNoticeProps {
  capacity: HistoryCapacity
  /** Mostra o atalho para a tela do histórico — desnecessário quando o aviso já está nela. */
  showNavigation?: boolean
}

/** Aviso de histórico de ajustes perto do limite (ainda dá para ajustar) ou cheio (ajustes bloqueados). */
export function HistoryCapacityNotice({ capacity, showNavigation = true }: HistoryCapacityNoticeProps) {
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)

  if (capacity.status === 'ok') return null

  const isFull = capacity.status === 'cheio'

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-3 rounded-md border px-4 py-3 text-sm ${
        isFull ? 'border-red-300 bg-red-50 text-red-800' : 'border-amber-300 bg-amber-50 text-amber-800'
      }`}
    >
      <span aria-hidden="true">⚠</span>
      <span>
        {isFull
          ? `Ajustes bloqueados: o histórico de ajustes está cheio (${formatCount(capacity.max)} eventos). Exporte e esvazie o histórico para continuar.`
          : `Histórico de ajustes quase cheio: ${formatCount(capacity.count)} de ${formatCount(capacity.max)} eventos. Exporte e esvazie o histórico antes que os ajustes sejam bloqueados.`}
      </span>
      {showNavigation && (
        <button
          type="button"
          onClick={() => setActiveSection('historico-ajustes')}
          className="rounded-md border border-current bg-white px-3 py-1 text-xs font-medium hover:bg-slate-50"
        >
          Ir para Histórico de ajustes
        </button>
      )}
    </div>
  )
}

import { useNavigationStore } from '../../state/useNavigationStore'

/** Aviso exibido nas telas de ajuste enquanto o nome do autor não foi informado — sem ele, os ajustes ficam bloqueados. */
export function AuthorRequiredNotice() {
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      <span aria-hidden="true">⚠</span>
      <span>
        Ajustes bloqueados: informe seu nome em Configurações. Cada ajuste fica registrado com autor, data e hora.
      </span>
      <button
        type="button"
        onClick={() => setActiveSection('configuracoes')}
        className="rounded-md border border-amber-400 bg-white px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
      >
        Ir para Configurações
      </button>
    </div>
  )
}

import { useFilterStore } from '../../state/useFilterStore'

/** Estado explícito para quando os filtros ativos não deixam nenhum registro — nunca uma tela em branco sem explicação. */
export function NoFilteredResults() {
  const reset = useFilterStore((state) => state.reset)

  return (
    <div className="rounded-lg border border-line bg-surface p-8 text-center">
      <p className="text-sm font-medium text-ink-2">Nenhum registro encontrado para os filtros selecionados.</p>
      <p className="mt-1 text-xs text-muted">Tente ajustar ou limpar os filtros para ver os dados novamente.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 rounded-md bg-accent-solid px-3 py-1.5 text-xs font-medium text-on-accent hover:bg-accent-solid-hover"
      >
        Limpar filtros
      </button>
    </div>
  )
}

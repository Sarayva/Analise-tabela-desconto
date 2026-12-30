import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount } from './format'

/** Avisa que os números da tela não são os da planilha enviada. */
export function AdjustmentsNotice({ count }: { count: number }) {
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  if (count === 0) return null

  return (
    <p className="rounded-md border border-line bg-subtle px-3 py-2 text-sm text-ink-2">
      {count === 1
        ? 'Os números já incluem 1 ajuste seu que ainda não está na planilha enviada.'
        : `Os números já incluem ${formatCount(count)} ajustes seus que ainda não estão na planilha enviada.`}{' '}
      <button type="button" onClick={() => setActiveSection('tabela-detalhada')} className="link">
        Ver em Corrigir
      </button>
    </p>
  )
}

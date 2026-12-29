import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount } from './format'

interface CommonCategoriesNoteProps {
  commonCount: number
  totalCount: number
}

/** Explica por que as médias não usam todas as categorias de cada cidade. */
export function CommonCategoriesNote({ commonCount, totalCount }: CommonCategoriesNoteProps) {
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  const missingCount = totalCount - commonCount

  return (
    <p className="rounded-md border border-line bg-subtle px-3 py-2 text-sm text-ink-2">
      As médias usam só{' '}
      {commonCount === 1 ? 'a categoria' : `as ${formatCount(commonCount)} categorias`} que todas as tabelas têm, para a
      comparação ser justa.{' '}
      {missingCount === 1 ? 'Falta 1 categoria' : `Faltam ${formatCount(missingCount)} categorias`} em alguma tabela.{' '}
      <button type="button" onClick={() => setActiveSection('categorias-ausentes')} className="link">
        Ver onde faltam
      </button>
    </p>
  )
}

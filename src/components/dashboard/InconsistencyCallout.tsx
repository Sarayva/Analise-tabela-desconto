import type { ReactNode } from 'react'
import type { SituationCount } from '../../domain/summarizeGapDistribution'
import { useFilterStore } from '../../state/useFilterStore'
import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount, formatPercentage } from './format'

interface InconsistencyCalloutProps {
  inconsistencies: SituationCount
  /** Combinações com os dois descontos preenchidos — o universo em que uma inconsistência pode existir. */
  totalWithGap: number
  /** Números de apoio, no rodapé do painel. */
  children: ReactNode
}

/** Destaque do Resumo: quantas combinações têm Fidelidade acima do Limite, com atalho para corrigi-las. */
export function InconsistencyCallout({ inconsistencies, totalWithGap, children }: InconsistencyCalloutProps) {
  return (
    <section className="on-dark rounded-xl bg-hero p-6">
      {inconsistencies.count === 0 ? (
        <NoInconsistencies totalWithGap={totalWithGap} />
      ) : (
        <InconsistencyCount inconsistencies={inconsistencies} totalWithGap={totalWithGap} />
      )}
      <div className="mt-6 border-t border-on-dark-line pt-5">{children}</div>
    </section>
  )
}

function NoInconsistencies({ totalWithGap }: { totalWithGap: number }) {
  return (
    <div>
      <h3 className="text-2xl font-semibold tracking-tight text-on-dark">Nenhuma inconsistência no filtro atual</h3>
      <p className="mt-1 text-sm text-on-dark-2">
        {totalWithGap === 0
          ? 'Nenhuma combinação deste filtro tem Fidelidade e Limite, então não há o que comparar.'
          : 'Em nenhuma combinação a Fidelidade passa do Limite.'}
      </p>
    </div>
  )
}

function InconsistencyCount({ inconsistencies, totalWithGap }: Omit<InconsistencyCalloutProps, 'children'>) {
  const setSituation = useFilterStore((state) => state.setSituation)
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)

  function showInconsistencies() {
    setSituation('inconsistencia')
    setActiveSection('tabela-detalhada')
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <p className="text-7xl leading-none font-bold tracking-tighter text-on-dark">
        {formatCount(inconsistencies.count)}
      </p>
      <div className="flex-1 basis-72">
        <h3 className="text-xl font-semibold tracking-tight text-on-dark">
          {inconsistencies.count === 1 ? 'inconsistência para corrigir' : 'inconsistências para corrigir'}
        </h3>
        <p className="mt-1 text-sm text-on-dark-2">
          A Fidelidade passa do Limite em {formatPercentage(inconsistencies.percentage)} das{' '}
          {formatCount(totalWithGap)} combinações de cidade e categoria.
        </p>
      </div>
      <button
        type="button"
        onClick={showInconsistencies}
        className="rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-hover"
      >
        Ver e corrigir
      </button>
    </div>
  )
}

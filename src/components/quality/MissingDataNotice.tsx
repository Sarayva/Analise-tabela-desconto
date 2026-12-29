import { useAnalysisData } from '../../state/useAnalysisData'
import { useNavigationStore } from '../../state/useNavigationStore'
import { formatCount } from '../dashboard/format'

/** O que ficou fora da análise muda o resultado, então o envio não pode passar em silêncio. */
export function MissingDataNotice() {
  const { qualityReport } = useAnalysisData()
  const setActiveSection = useNavigationStore((state) => state.setActiveSection)
  if (!qualityReport) return null

  const skippedRows = qualityReport.skippedRowsInDiscounts + qualityReport.skippedRowsInStores
  const { storesWithoutTabela, withoutPair } = qualityReport.tabelaProblems
  const problems = [
    { count: skippedRows, labels: ['linha incompleta', 'linhas incompletas'] },
    { count: storesWithoutTabela.length, labels: ['loja sem tabela', 'lojas sem tabela'] },
    { count: withoutPair.length, labels: ['tabela só em uma das abas', 'tabelas só em uma das abas'] },
  ]
    .filter(({ count }) => count > 0)
    .map(({ count, labels }) => `${formatCount(count)} ${labels[count === 1 ? 0 : 1]}`)
  if (problems.length === 0) return null

  return (
    <p className="text-sm text-warn">
      <span aria-hidden="true">⚠ </span>
      Fora da análise: {problems.join(', ')}.{' '}
      <button type="button" onClick={() => setActiveSection('conferencia')} className="link">
        Ver na Conferência
      </button>
    </p>
  )
}

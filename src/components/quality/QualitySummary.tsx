import type { ReactNode } from 'react'
import type { DataQualityReport } from '../../validation/buildDataQualityReport'
import { formatCount, formatPercentage } from '../dashboard/format'
import { DetailTable } from './DetailTable'
import { QualityCheckItem } from './QualityCheckItem'

interface QualitySummaryProps {
  report: DataQualityReport
}

interface QualityCheck {
  id: string
  count: number
  okLabel: string
  problemLabel: [singular: string, plural: string]
  description?: string
  details?: ReactNode
}

const OUTLIER_REASON_LABEL: Record<string, string> = {
  negativo: 'negativo',
  acima_de_100: 'acima de 100%',
}

/** O que foi cruzado entre as duas planilhas e o que merece conferência: problemas à vista, o que está certo recolhido. */
export function QualitySummary({ report }: QualitySummaryProps) {
  const checks = buildChecks(report)
  const problems = checks.filter((check) => check.count > 0)
  const passed = checks.filter((check) => check.count === 0)

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Conferência das planilhas</h3>

      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
        <Kpi label="Cidades" value={report.totalCities} />
        <Kpi label="Categorias" value={report.totalCategories} />
        <Kpi label="Combinações de cidade e categoria" value={report.totalCombinations} />
        <Kpi label="Com Fidelidade e Limite" value={report.matchedCombinations.length} />
      </dl>

      {problems.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y divide-line border-y border-line">
          {problems.map((check) => (
            <QualityCheckItem
              key={check.id}
              count={check.count}
              problemLabel={check.problemLabel}
              description={check.description}
            >
              {check.details}
            </QualityCheckItem>
          ))}
        </ul>
      )}

      {passed.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-ok">
            ✓{' '}
            {problems.length === 0
              ? `Nenhum problema nas ${passed.length} verificações`
              : passed.length === 1
                ? '1 verificação sem problema'
                : `${passed.length} verificações sem problema`}
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm text-ink-2">
            {passed.map((check) => (
              <li key={check.id}>
                <span className="mr-2 text-ok" aria-hidden="true">
                  ✓
                </span>
                {check.okLabel}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

function buildChecks(report: DataQualityReport): QualityCheck[] {
  const duplicates = [...report.duplicatesInFidelity, ...report.duplicatesInLimit]

  return [
    {
      id: 'linhas-ignoradas',
      count: report.skippedRowsInFidelity + report.skippedRowsInLimit,
      okLabel: 'Nenhuma linha ignorada por falta de código, categoria ou percentual',
      problemLabel: [
        'linha ignorada por falta de código, categoria ou percentual',
        'linhas ignoradas por falta de código, categoria ou percentual',
      ],
      description: 'Essas linhas não entram na análise. A planilha original não foi alterada.',
    },
    {
      id: 'repetidas',
      count: duplicates.length,
      okLabel: 'Nenhuma combinação de cidade e categoria repetida na mesma planilha',
      problemLabel: [
        'combinação de cidade e categoria repetida na mesma planilha',
        'combinações de cidade e categoria repetidas na mesma planilha',
      ],
      details: (
        <DetailTable
          items={duplicates}
          columns={[
            { header: 'Cidade', render: (item) => item.city },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Ocorrências', render: (item) => item.occurrences },
          ]}
        />
      ),
    },
    {
      id: 'so-na-fidelidade',
      count: report.onlyInFidelity.length,
      okLabel: 'Nenhuma combinação só na planilha de Fidelidade',
      problemLabel: [
        'combinação só na planilha de Fidelidade, sem Limite',
        'combinações só na planilha de Fidelidade, sem Limite',
      ],
      details: (
        <DetailTable
          items={report.onlyInFidelity}
          columns={[
            { header: 'Cidade', render: (item) => item.city },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Fidelidade', render: (item) => formatPercentage(item.fidelityPercentage) },
          ]}
        />
      ),
    },
    {
      id: 'so-no-limite',
      count: report.onlyInLimit.length,
      okLabel: 'Nenhuma combinação só na planilha de Limite',
      problemLabel: [
        'combinação só na planilha de Limite, sem Fidelidade',
        'combinações só na planilha de Limite, sem Fidelidade',
      ],
      details: (
        <DetailTable
          items={report.onlyInLimit}
          columns={[
            { header: 'Cidade', render: (item) => item.city },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Limite', render: (item) => formatPercentage(item.limitPercentage) },
          ]}
        />
      ),
    },
    {
      id: 'fora-da-faixa',
      count: report.percentageOutliers.length,
      okLabel: 'Nenhum percentual fora de 0% a 100%',
      problemLabel: ['percentual fora de 0% a 100%', 'percentuais fora de 0% a 100%'],
      details: (
        <DetailTable
          items={report.percentageOutliers}
          columns={[
            { header: 'Cidade', render: (item) => item.city },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Percentual', render: (item) => formatPercentage(item.percentage) },
            { header: 'Motivo', render: (item) => OUTLIER_REASON_LABEL[item.reason] },
          ]}
        />
      ),
    },
    {
      id: 'grafia-das-cidades',
      count: report.cityNameVariants.length,
      okLabel: 'Nenhuma cidade escrita de forma diferente nas duas planilhas',
      problemLabel: [
        'cidade talvez escrita de forma diferente nas duas planilhas',
        'cidades talvez escritas de forma diferente nas duas planilhas',
      ],
      description: 'O painel não corrige isso sozinho: confira se é a mesma cidade.',
      details: (
        <DetailTable
          items={report.cityNameVariants}
          columns={[
            { header: 'Na Fidelidade', render: (item) => item.cityA },
            { header: 'No Limite', render: (item) => item.cityB },
          ]}
        />
      ),
    },
  ]
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-semibold text-ink">{formatCount(value)}</dd>
    </div>
  )
}

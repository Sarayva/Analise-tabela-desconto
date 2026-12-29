import type { ReactNode } from 'react'
import { tabelaDisplayLabel } from '../../domain/tabelaDisplayLabel'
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

/** O que foi cruzado entre as abas da planilha e o que merece conferência: problemas à vista, o que está certo recolhido. */
export function QualitySummary({ report }: QualitySummaryProps) {
  const checks = buildChecks(report)
  const problems = checks.filter((check) => check.count > 0)
  const passed = checks.filter((check) => check.count === 0)

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold tracking-tight text-ink">Conferência da planilha</h3>

      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
        <Kpi label="Tabelas" value={report.totalCities} />
        <Kpi label="Categorias" value={report.totalCategories} />
        <Kpi label="Combinações de tabela e categoria" value={report.totalCombinations} />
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
  const { storesWithoutTabela, withoutPair, withoutStore, withDifferentNames } = report.tabelaProblems

  return [
    {
      id: 'lojas-sem-tabela',
      count: storesWithoutTabela.length,
      okLabel: 'Todas as lojas têm uma tabela de desconto',
      problemLabel: ['loja sem tabela de desconto', 'lojas sem tabela de desconto'],
      description: 'Os códigos delas na aba LOJAS não batem com um par de tabelas. Corrija na planilha e envie de novo.',
      details: (
        <DetailTable
          items={storesWithoutTabela}
          columns={[
            { header: 'Loja', render: (item) => item.storeCode },
            { header: 'Nome', render: (item) => item.storeName },
          ]}
        />
      ),
    },
    {
      id: 'lojas-repetidas',
      count: report.repeatedStoreCodes.length,
      okLabel: 'Nenhuma loja repetida na aba LOJAS',
      problemLabel: ['loja repetida na aba LOJAS', 'lojas repetidas na aba LOJAS'],
      description: 'O painel usa a primeira linha de cada uma.',
      details: (
        <DetailTable items={report.repeatedStoreCodes} columns={[{ header: 'Loja', render: (item) => item }]} />
      ),
    },
    {
      id: 'tabelas-sem-par',
      count: withoutPair.length,
      okLabel: 'Todas as tabelas estão nas abas FIDELIDADE e LIMITE',
      problemLabel: ['tabela só em uma das abas de desconto', 'tabelas só em uma das abas de desconto'],
      description: 'Sem os dois lados não há GAP para calcular. Confira os códigos na planilha.',
      details: (
        <DetailTable
          items={withoutPair}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.name) },
            { header: 'Cód. Fidelidade', render: (item) => item.fidelityCode ?? 'não encontrada' },
            { header: 'Cód. Limite', render: (item) => item.limitCode ?? 'não encontrada' },
          ]}
        />
      ),
    },
    {
      id: 'tabelas-sem-loja',
      count: withoutStore.length,
      okLabel: 'Todas as tabelas são usadas por alguma loja',
      problemLabel: ['tabela que nenhuma loja usa', 'tabelas que nenhuma loja usa'],
      details: (
        <DetailTable
          items={withoutStore}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.name) },
            { header: 'Cód. Fidelidade', render: (item) => item.fidelityCode ?? '—' },
            { header: 'Cód. Limite', render: (item) => item.limitCode ?? '—' },
          ]}
        />
      ),
    },
    {
      id: 'maximo-menor-que-padrao',
      count: report.maxBelowStandard.length,
      okLabel: 'Nenhum "% Desc. máx." menor que o "% Desc. padrão"',
      problemLabel: [
        'linha com "% Desc. máx." menor que o "% Desc. padrão"',
        'linhas com "% Desc. máx." menor que o "% Desc. padrão"',
      ],
      description: 'Não muda o GAP, que usa o padrão, mas costuma ser erro de digitação.',
      details: (
        <DetailTable
          items={report.maxBelowStandard}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.city) },
            { header: 'Código', render: (item) => item.categoryCode },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Padrão', render: (item) => formatPercentage(item.percentage) },
            { header: 'Máx.', render: (item) => formatPercentage(item.maxPercentage) },
          ]}
        />
      ),
    },
    {
      id: 'linhas-ignoradas',
      count: report.skippedRowsInDiscounts,
      okLabel: 'Nenhuma linha ignorada por falta de código, categoria ou percentual',
      problemLabel: [
        'linha ignorada por falta de código, categoria ou percentual',
        'linhas ignoradas por falta de código, categoria ou percentual',
      ],
      description: 'Essas linhas não entram na análise.',
    },
    {
      id: 'lojas-ignoradas',
      count: report.skippedRowsInStores,
      okLabel: 'Nenhuma linha incompleta na aba LOJAS',
      problemLabel: ['linha incompleta na aba LOJAS', 'linhas incompletas na aba LOJAS'],
      description: 'Falta a loja, a tabela ou um dos códigos. Essas lojas não entram na análise.',
    },
    {
      id: 'repetidas',
      count: duplicates.length,
      okLabel: 'Nenhuma categoria repetida na mesma tabela',
      problemLabel: [
        'categoria repetida na mesma tabela',
        'categorias repetidas na mesma tabela',
      ],
      details: (
        <DetailTable
          items={duplicates}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.city) },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Ocorrências', render: (item) => item.occurrences },
          ]}
        />
      ),
    },
    {
      id: 'so-na-fidelidade',
      count: report.onlyInFidelity.length,
      okLabel: 'Nenhuma categoria só na Fidelidade',
      problemLabel: [
        'categoria só na Fidelidade, sem Limite',
        'categorias só na Fidelidade, sem Limite',
      ],
      details: (
        <DetailTable
          items={report.onlyInFidelity}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.city) },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Fidelidade', render: (item) => formatPercentage(item.fidelityPercentage) },
          ]}
        />
      ),
    },
    {
      id: 'so-no-limite',
      count: report.onlyInLimit.length,
      okLabel: 'Nenhuma categoria só no Limite',
      problemLabel: [
        'categoria só no Limite, sem Fidelidade',
        'categorias só no Limite, sem Fidelidade',
      ],
      details: (
        <DetailTable
          items={report.onlyInLimit}
          columns={[
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.city) },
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
            { header: 'Tabela', render: (item) => tabelaDisplayLabel(item.city) },
            { header: 'Categoria', render: (item) => item.categoryDescription },
            { header: 'Percentual', render: (item) => formatPercentage(item.percentage) },
            { header: 'Motivo', render: (item) => OUTLIER_REASON_LABEL[item.reason] },
          ]}
        />
      ),
    },
    {
      id: 'nomes-diferentes',
      count: withDifferentNames.length,
      okLabel: 'Nenhuma tabela com nome diferente entre as abas',
      problemLabel: ['tabela com nome diferente entre as abas', 'tabelas com nome diferente entre as abas'],
      description: 'Não afeta a análise, que liga as tabelas pelo código.',
      details: (
        <DetailTable
          items={withDifferentNames}
          columns={[
            { header: 'Na FIDELIDADE', render: (item) => item.titles.fidelity ?? '—' },
            { header: 'Na LIMITE', render: (item) => item.titles.limit ?? '—' },
            { header: 'Na LOJAS', render: (item) => item.titles.stores ?? '—' },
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

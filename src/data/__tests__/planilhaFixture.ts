import * as XLSX from 'xlsx'
import type { SheetGrid } from '../sheetGrid'

type Row = unknown[]

const FIDELITY_HEADER = ['Código', 'Descrição da categoria', '% Desc. padrão', '% Desc. máx.']
const LIMIT_HEADER = ['Código', 'Descrição da categoria', '% Desc. Limite']

/** Tabelas lado a lado, separadas por uma coluna vazia, como na planilha real. */
function sideBySide(header: string[], tabelas: { title: string; rows: Row[] }[]): Row[] {
  const height = Math.max(...tabelas.map(({ rows }) => rows.length))
  const line = (getCells: (tabela: { title: string; rows: Row[] }) => Row) =>
    tabelas.flatMap((tabela, index) => {
      const cells = [...getCells(tabela), ...header.map(() => null)].slice(0, header.length)
      return index === 0 ? cells : [null, ...cells]
    })

  return [
    line(({ title }) => [title]),
    line(() => header),
    ...Array.from({ length: height }, (_, index) => line(({ rows }) => rows[index] ?? [])),
  ]
}

export const fidelitySheet = (tabelas: { title: string; rows: Row[] }[]): SheetGrid => ({
  sheetName: 'FIDELIDADE',
  rows: sideBySide(FIDELITY_HEADER, tabelas),
})

export const limitSheet = (tabelas: { title: string; rows: Row[] }[]): SheetGrid => ({
  sheetName: 'LIMITE',
  rows: sideBySide(LIMIT_HEADER, tabelas),
})

/** Inclui o resumo por tabela que fica ao lado, com cabeçalhos iguais aos da lista de lojas. */
export const storeSheet = (stores: Row[]): SheetGrid => ({
  sheetName: 'LOJAS',
  rows: [
    ['Loja', 'Tabela', 'Cód. Fidelidade', 'Cód. Limite', null, 'Tabela', 'Cód. Fidelidade', 'Cód. Limite', 'Qtd. lojas'],
    ...stores.map((store, index) => (index === 0 ? [...store, null, 'RESUMO', 9998, 9999, 1] : store)),
  ],
})

/** Planilha pequena, com valores inventados: Loanda (com erro de digitação na Fidelidade) e Flex. */
export function samplePlanilha(): SheetGrid[] {
  return [
    fidelitySheet([
      { title: '2225 - LOANA', rows: [[418, 'ANALGESICO', 17, 17], [530, 'SIMILAR', 8, 5]] },
      { title: '2446 - FLEX MARINGA', rows: [[418, 'ANALGESICO', 15, 15], [530, 'SIMILAR', 5, 5], [819, 'CONTROLADO', 9, 9]] },
    ]),
    limitSheet([
      { title: '2448 - FLEX MARINGA', rows: [[418, 'ANALGESICO', 18], [530, 'SIMILAR', 7]] },
      { title: '2226 - LOANDA', rows: [[418, 'ANALGESICO', 20], [530, 'SIMILAR', 6]] },
    ]),
    storeSheet([
      [55, 'LOANDA', 2225, 2226],
      [9, 'FLEX MARINGA', 2446, 2448],
      [10, 'FLEX MARINGA', 2446, 2448],
    ]),
  ]
}

export function toXlsx(sheets: SheetGrid[]): ArrayBuffer {
  const workbook = XLSX.utils.book_new()
  for (const { sheetName, rows } of sheets) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), sheetName)
  }
  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
}

export const planilhaFile = (sheets: SheetGrid[] = samplePlanilha(), name = 'TABELAS.xlsx') =>
  new File([toXlsx(sheets)], name)

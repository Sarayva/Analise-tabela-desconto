import type { SourceFile } from '../domain/types'

/** Formatos aceitos no relatório de cupons. */
export const ACCEPTED_EXTENSIONS = ['.xlsx', '.xls', '.csv'] as const

/** A planilha de descontos precisa ser .xlsx: é o único formato em que a exportação consegue trocar só as células ajustadas. */
export const PLANILHA_EXTENSIONS = ['.xlsx'] as const

export const PLANILHA_SHEET_NAME = {
  fidelidade: 'FIDELIDADE',
  limite: 'LIMITE',
  lojas: 'LOJAS',
} as const satisfies Record<SourceFile | 'lojas', string>

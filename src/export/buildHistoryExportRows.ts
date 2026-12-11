import { ADJUSTMENT_ACTION_LABEL } from '../domain/adjustmentHistory'
import { formatDateTime } from '../domain/formatDateTime'
import { adjustmentKey } from '../domain/resolveAdjustedValues'
import { tabelaDisplayLabel } from '../domain/tabelaDisplayLabel'
import type { AdjustmentHistoryEvent } from '../domain/types'

/**
 * Linhas do histórico de ajustes para planilha, na ordem em que aconteceram.
 * Célula vazia nas colunas de valor = sem ajuste naquele momento (valia o
 * valor original do arquivo). `categoryDescriptions` vem dos arquivos
 * carregados na sessão (chave `adjustmentKey`); sem eles, a descrição fica
 * vazia e o código identifica a categoria.
 */
export function buildHistoryExportRows(
  history: AdjustmentHistoryEvent[],
  categoryDescriptions: ReadonlyMap<string, string>,
): Record<string, unknown>[] {
  return history.map((event) => ({
    'Data/hora': formatDateTime(event.at),
    Autor: event.by,
    Ação: ADJUSTMENT_ACTION_LABEL[event.action],
    Tabela: tabelaDisplayLabel(event.tabela),
    Código: event.categoryCode,
    Categoria: categoryDescriptions.get(adjustmentKey(event.tabela, event.categoryCode)) ?? '',
    'Ajuste Fidelidade antes (%)': event.before.fidelity,
    'Ajuste Fidelidade depois (%)': event.after.fidelity,
    'Ajuste Limite antes (%)': event.before.limit,
    'Ajuste Limite depois (%)': event.after.limit,
  }))
}

/**
 * Tipos centrais do domínio de análise de descontos.
 * Nenhuma dependência de React, I/O ou bibliotecas externas — apenas modelo de dados.
 */

export type SourceFile = 'fidelidade' | 'limite'

/** Uma linha normalizada, já ligada a uma cidade, vinda de um dos dois arquivos. */
export interface DiscountEntry {
  city: string
  categoryCode: number
  categoryDescription: string
  percentage: number
  source: SourceFile
}

/**
 * Uma combinação Cidade + Categoria já cruzada entre os dois arquivos, antes
 * do cálculo de GAP (etapa de validação/junção). `fidelityPercentage` ou
 * `limitPercentage` são `null` quando a combinação existe em apenas um dos
 * dois arquivos.
 */
export interface EntryPair {
  city: string
  categoryCode: number
  categoryDescription: string
  fidelityPercentage: number | null
  limitPercentage: number | null
}

export type GapSituation = 'inconsistencia' | 'sem_espaco_adicional' | 'regular'

/**
 * Registro cruzado Fidelidade x Limite para uma cidade + categoria.
 * `fidelityPercentage` ou `limitPercentage` podem ser `null` quando o registro
 * existe em apenas um dos dois arquivos — isso nunca deve ser tratado como zero.
 */
export interface DiscountRecord {
  city: string
  categoryCode: number
  categoryDescription: string
  fidelityPercentage: number | null
  limitPercentage: number | null
  gap: number | null
  situation: GapSituation | 'sem_par'
}

/** Um `DiscountRecord` que existe nos dois arquivos — os três campos numéricos deixam de ser opcionais. */
export interface MatchedDiscountRecord extends DiscountRecord {
  fidelityPercentage: number
  limitPercentage: number
  gap: number
  situation: GapSituation
}

export function isMatchedRecord(record: DiscountRecord): record is MatchedDiscountRecord {
  return record.gap !== null
}

/** Uma loja atribuída a uma cidade/tabela de desconto, extraída da tabela auxiliar dentro da mesma aba do arquivo de desconto. */
export interface StoreAssignment {
  storeCode: number
  storeName: string
  tabela: string
}

/** Uma loja da lista oficial (código, nome, cidade de origem) — fonte de verdade independente dos arquivos de desconto. */
export interface StoreDirectoryEntry {
  code: number
  label: string
  city: string
}

/** Como o ajuste foi feito: campo a campo na Tabela detalhada, ou pela tela de Ajuste em massa. */
export type AdjustmentOrigin = 'individual' | 'em_massa'

/**
 * Ajuste manual de Fidelidade/Limite para uma Cidade + Categoria. `null` num
 * campo = sem ajuste, usa o valor original. Os campos de autoria descrevem a
 * última alteração e são opcionais porque ajustes salvos antes de a autoria
 * ser registrada não os têm.
 */
export interface Adjustment {
  fidelity: number | null
  limit: number | null
  /** Nome informado em Configurações por quem fez a última alteração (declarado, não verificado). */
  updatedBy?: string
  /** Data/hora (ISO) da última alteração. */
  updatedAt?: string
  origin?: AdjustmentOrigin
}

/** Valores de um ajuste num dado momento. `null` = sem ajuste naquele campo (vale o valor original do arquivo). */
export interface AdjustmentValues {
  fidelity: number | null
  limit: number | null
}

export type AdjustmentHistoryAction = 'ajuste_individual' | 'ajuste_em_massa' | 'remocao'

/** Uma alteração ou remoção de ajuste, registrada no histórico: quem, quando, onde, e os valores antes e depois. */
export interface AdjustmentHistoryEvent {
  /** Data/hora (ISO). */
  at: string
  /** Nome informado em Configurações (declarado, não verificado). */
  by: string
  action: AdjustmentHistoryAction
  /** Tabela de desconto (`DiscountRecord.city`). */
  tabela: string
  categoryCode: number
  before: AdjustmentValues
  after: AdjustmentValues
}

/** Registro de que o histórico foi exportado e esvaziado — os eventos anteriores só existem no arquivo exportado. */
export interface HistoryArchive {
  at: string
  by: string
  eventCount: number
}

/**
 * Uma venda que precisou de desconto excepcional (cupom/ajuste manual de
 * preço), já normalizada — vem do relatório de cupons, não dos arquivos de
 * desconto Fidelidade/Limite.
 */
export interface CupomEntry {
  city: string
  storeCode: number
  categoryDescription: string
  cupomNumber: string
  saleDate: string
  saleValue: number
  discountValue: number
  discountPercentage: number
}

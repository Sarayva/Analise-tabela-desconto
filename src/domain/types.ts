/**
 * Tipos centrais do domínio de análise de descontos.
 * Nenhuma dependência de React, I/O ou bibliotecas externas — apenas modelo de dados.
 */

export type SourceFile = 'fidelidade' | 'limite'

/** Uma linha normalizada, já ligada a uma cidade, vinda de uma das duas abas de desconto. */
export interface DiscountEntry {
  city: string
  categoryCode: number
  categoryDescription: string
  percentage: number
  /** "% Desc. máx." da aba FIDELIDADE. Não entra no cálculo do GAP, só na conferência. */
  maxPercentage?: number | null
  source: SourceFile
}

/**
 * Uma combinação Cidade + Categoria já cruzada entre as duas abas, antes
 * do cálculo de GAP (etapa de validação/junção). `fidelityPercentage` ou
 * `limitPercentage` são `null` quando a combinação existe em apenas uma das
 * duas abas.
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
 * existe em apenas uma das duas abas — isso nunca deve ser tratado como zero.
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

/** Um `DiscountRecord` que existe nas duas abas — os três campos numéricos deixam de ser opcionais. */
export interface MatchedDiscountRecord extends DiscountRecord {
  fidelityPercentage: number
  limitPercentage: number
  gap: number
  situation: GapSituation
}

export function isMatchedRecord(record: DiscountRecord): record is MatchedDiscountRecord {
  return record.gap !== null
}

/** Uma linha da aba LOJAS: a loja e os códigos das tabelas de Fidelidade e Limite que ela usa. */
export interface StoreRow {
  storeCode: number
  /** Só existe se a aba tiver a coluna "Nome". */
  storeName: string | null
  tabelaName: string
  fidelityCode: number
  limitCode: number
}

export interface StoreTabela {
  storeCode: number
  storeName: string
  city: string
  /**
   * Tabela de desconto da loja (mesmo valor de `DiscountRecord.city`). `null`
   * quando os códigos da aba LOJAS não levam a uma tabela.
   */
  tabela: string | null
}

/** Ajuste manual de Fidelidade/Limite para uma Cidade + Categoria, feito na Tabela detalhada. `null` num campo = sem ajuste, usa o valor original. */
export interface Adjustment {
  fidelity: number | null
  limit: number | null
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

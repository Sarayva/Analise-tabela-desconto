import type { DiscountRecord } from './types'

export type AdjustmentBase = 'fidelidade' | 'limite'

export interface BulkAdjustmentEntry {
  categoryCode: number
  /** Novo valor de ajuste pra Fidelidade — `null` significa "sem ajuste, usa o original". */
  fidelity: number | null
  /** Novo valor de ajuste pra Limite — mesma regra acima. */
  limit: number | null
}

export interface BulkAdjustmentResult {
  entries: BulkAdjustmentEntry[]
  /** Categorias da tabela sem valor de base (nem original, nem editado agora) — não dá pra calcular, ficam de fora. */
  skippedCount: number
}

/**
 * Calcula, pra cada categoria de uma tabela, o ajuste necessário pra que
 * GAP (Limite - Fidelidade) seja igual a `gap` — a base escolhida fica
 * intocada (o valor original de cada categoria) e a outra ponta é
 * recalculada, EXCETO quando `baseOverrides` traz um valor editado agora
 * pra aquela categoria (ex.: uma categoria sem valor original, preenchida na
 * hora, ou uma correção pontual antes de aplicar em massa) — nesse caso o
 * valor editado vira a nova base. Não aplica nada sozinho — só calcula; quem
 * chama decide como gravar (ver useAdjustmentsStore).
 */
export function computeBulkAdjustment(
  records: DiscountRecord[],
  tabela: string,
  base: AdjustmentBase,
  gap: number,
  baseOverrides: Record<number, number> = {},
): BulkAdjustmentResult {
  const entries: BulkAdjustmentEntry[] = []
  let skippedCount = 0

  for (const record of records) {
    if (record.city !== tabela) continue

    const override = baseOverrides[record.categoryCode]
    const original = base === 'fidelidade' ? record.fidelityPercentage : record.limitPercentage
    const baseValue = override ?? original

    if (baseValue === undefined || baseValue === null) {
      skippedCount += 1
      continue
    }

    const otherValue = base === 'fidelidade' ? baseValue + gap : baseValue - gap
    // Sem edição: não grava ajuste na base (null = mantém o original). Com
    // edição: grava o valor editado como o novo ajuste da base.
    const baseAdjustment = override ?? null

    entries.push({
      categoryCode: record.categoryCode,
      fidelity: base === 'fidelidade' ? baseAdjustment : otherValue,
      limit: base === 'fidelidade' ? otherValue : baseAdjustment,
    })
  }

  return { entries, skippedCount }
}

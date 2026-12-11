import { describe, expect, it } from 'vitest'
import { appendHistoryEvent, assessHistoryCapacity } from '../adjustmentHistory'
import type { AdjustmentHistoryEvent } from '../types'

const MERGE_WINDOW_MS = 5 * 60 * 1000

function at(minutes: number, seconds = 0): string {
  return new Date(2026, 9, 2, 14, minutes, seconds).toISOString()
}

function event(overrides: Partial<AdjustmentHistoryEvent>): AdjustmentHistoryEvent {
  return {
    at: at(0),
    by: 'Maria',
    action: 'ajuste_individual',
    tabela: 'Loanda',
    categoryCode: 1,
    before: { fidelity: null, limit: null },
    after: { fidelity: 12, limit: null },
    ...overrides,
  }
}

describe('appendHistoryEvent', () => {
  it('acrescenta um evento sem alterar a lista original', () => {
    const history: AdjustmentHistoryEvent[] = []
    const next = appendHistoryEvent(history, event({}), MERGE_WINDOW_MS)

    expect(next).toHaveLength(1)
    expect(history).toHaveLength(0)
  })

  it('não registra um evento que não muda nada', () => {
    const unchanged = event({ before: { fidelity: 12, limit: null }, after: { fidelity: 12, limit: null } })
    expect(appendHistoryEvent([], unchanged, MERGE_WINDOW_MS)).toEqual([])
  })

  it('junta digitações seguidas do mesmo autor na mesma categoria, mantendo o "antes" original', () => {
    let history = appendHistoryEvent([], event({ at: at(0, 0), after: { fidelity: 1, limit: null } }), MERGE_WINDOW_MS)
    history = appendHistoryEvent(
      history,
      event({ at: at(0, 1), before: { fidelity: 1, limit: null }, after: { fidelity: 12, limit: null } }),
      MERGE_WINDOW_MS,
    )
    history = appendHistoryEvent(
      history,
      event({ at: at(0, 2), before: { fidelity: 12, limit: null }, after: { fidelity: 12.5, limit: null } }),
      MERGE_WINDOW_MS,
    )

    expect(history).toEqual([
      event({ at: at(0, 2), before: { fidelity: null, limit: null }, after: { fidelity: 12.5, limit: null } }),
    ])
  })

  it('junta Fidelidade e Limite da mesma categoria num evento só', () => {
    let history = appendHistoryEvent([], event({ at: at(0) }), MERGE_WINDOW_MS)
    history = appendHistoryEvent(
      history,
      event({ at: at(1), before: { fidelity: 12, limit: null }, after: { fidelity: 12, limit: 20 } }),
      MERGE_WINDOW_MS,
    )

    expect(history).toHaveLength(1)
    expect(history[0].before).toEqual({ fidelity: null, limit: null })
    expect(history[0].after).toEqual({ fidelity: 12, limit: 20 })
  })

  it('remove o evento quando a pessoa digita e apaga, voltando ao valor inicial', () => {
    let history = appendHistoryEvent([], event({ at: at(0) }), MERGE_WINDOW_MS)
    history = appendHistoryEvent(
      history,
      event({ at: at(1), before: { fidelity: 12, limit: null }, after: { fidelity: null, limit: null } }),
      MERGE_WINDOW_MS,
    )

    expect(history).toEqual([])
  })

  it('não junta quando passa da janela de tempo', () => {
    let history = appendHistoryEvent([], event({ at: at(0) }), MERGE_WINDOW_MS)
    history = appendHistoryEvent(
      history,
      event({ at: at(5, 1), before: { fidelity: 12, limit: null }, after: { fidelity: 13, limit: null } }),
      MERGE_WINDOW_MS,
    )

    expect(history).toHaveLength(2)
  })

  it('não junta autores, categorias ou tabelas diferentes', () => {
    const first = [event({ at: at(0) })]
    const next = { at: at(1), before: { fidelity: 12, limit: null }, after: { fidelity: 13, limit: null } }

    expect(appendHistoryEvent(first, event({ ...next, by: 'João' }), MERGE_WINDOW_MS)).toHaveLength(2)
    expect(appendHistoryEvent(first, event({ ...next, categoryCode: 2 }), MERGE_WINDOW_MS)).toHaveLength(2)
    expect(appendHistoryEvent(first, event({ ...next, tabela: 'Sarandi' }), MERGE_WINDOW_MS)).toHaveLength(2)
  })

  it('não junta ajuste em massa nem remoção', () => {
    const first = [event({ at: at(0) })]
    const next = { at: at(1), before: { fidelity: 12, limit: null }, after: { fidelity: null, limit: null } }

    expect(appendHistoryEvent(first, event({ ...next, action: 'remocao' }), MERGE_WINDOW_MS)).toHaveLength(2)
    expect(appendHistoryEvent(first, event({ ...next, action: 'ajuste_em_massa' }), MERGE_WINDOW_MS)).toHaveLength(2)
  })
})

describe('assessHistoryCapacity', () => {
  it('está ok abaixo do limiar de aviso', () => {
    expect(assessHistoryCapacity(799, 1000, 0.8)).toEqual({ status: 'ok', count: 799, max: 1000, remaining: 201 })
  })

  it('avisa a partir do limiar', () => {
    expect(assessHistoryCapacity(800, 1000, 0.8).status).toBe('proximo_do_limite')
    expect(assessHistoryCapacity(999, 1000, 0.8)).toMatchObject({ status: 'proximo_do_limite', remaining: 1 })
  })

  it('está cheio no limite', () => {
    expect(assessHistoryCapacity(1000, 1000, 0.8)).toMatchObject({ status: 'cheio', remaining: 0 })
  })
})

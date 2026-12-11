import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HISTORY_MAX_EVENTS } from '../../config/adjustmentHistory'
import type { AdjustmentHistoryEvent } from '../../domain/types'
import { useAdjustmentsStore } from '../useAdjustmentsStore'

const NOW = new Date(2026, 9, 2, 14, 30)

function store() {
  return useAdjustmentsStore.getState()
}

function fullHistory(): AdjustmentHistoryEvent[] {
  return Array.from({ length: HISTORY_MAX_EVENTS }, (_, index) => ({
    at: new Date(2026, 0, 1).toISOString(),
    by: 'João',
    action: 'ajuste_em_massa' as const,
    tabela: 'Sarandi',
    categoryCode: index,
    before: { fidelity: null, limit: null },
    after: { fidelity: 1, limit: null },
  }))
}

describe('useAdjustmentsStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    useAdjustmentsStore.setState({ adjustments: {}, history: [], lastArchive: null })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('autoria', () => {
    it('grava autor, data/hora e origem num ajuste individual', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, '  Maria ')

      expect(store().adjustments['Loanda::1']).toEqual({
        fidelity: 12,
        limit: null,
        updatedBy: 'Maria',
        updatedAt: NOW.toISOString(),
        origin: 'individual',
      })
    })

    it('atualiza a autoria quando outra pessoa altera o mesmo ajuste depois, preservando o outro campo', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      const later = new Date(2026, 9, 3, 9, 0)
      vi.setSystemTime(later)
      store().setLimitAdjustment('Loanda', 1, 20, 'João')

      expect(store().adjustments['Loanda::1']).toEqual({
        fidelity: 12,
        limit: 20,
        updatedBy: 'João',
        updatedAt: later.toISOString(),
        origin: 'individual',
      })
    })

    it('grava o ajuste em massa com a mesma data/hora e origem "em_massa" em todas as categorias', () => {
      store().applyBulkAdjustments(
        'Loanda',
        [
          { categoryCode: 1, fidelity: null, limit: 15 },
          { categoryCode: 2, fidelity: 10, limit: 15 },
        ],
        'Maria',
      )

      const stamp = { updatedBy: 'Maria', updatedAt: NOW.toISOString(), origin: 'em_massa' }
      expect(store().adjustments['Loanda::1']).toEqual({ fidelity: null, limit: 15, ...stamp })
      expect(store().adjustments['Loanda::2']).toEqual({ fidelity: 10, limit: 15, ...stamp })
    })

    it('o ajuste em massa substitui o ajuste anterior das categorias e não toca nas outras tabelas', () => {
      store().setFidelityAdjustment('Loanda', 1, 99, 'João')
      store().setFidelityAdjustment('Sarandi', 1, 7, 'João')

      store().applyBulkAdjustments('Loanda', [{ categoryCode: 1, fidelity: null, limit: 15 }], 'Maria')

      expect(store().adjustments['Loanda::1']).toMatchObject({ fidelity: null, limit: 15, updatedBy: 'Maria' })
      expect(store().adjustments['Sarandi::1']).toMatchObject({ fidelity: 7, updatedBy: 'João' })
    })

    it('não grava nem remove nada sem autor informado', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      const before = { adjustments: store().adjustments, history: store().history }

      store().setFidelityAdjustment('Loanda', 2, 12, '   ')
      store().setLimitAdjustment('Loanda', 2, 12, '')
      store().applyBulkAdjustments('Loanda', [{ categoryCode: 3, fidelity: 1, limit: 2 }], '')
      store().clearAdjustment('Loanda', 1, ' ')

      expect(store().adjustments).toEqual(before.adjustments)
      expect(store().history).toEqual(before.history)
    })

    it('preserva um ajuste salvo antes do registro de autoria (formato antigo, sem autor)', () => {
      useAdjustmentsStore.setState({ adjustments: { 'Loanda::1': { fidelity: 12, limit: null } } })

      expect(store().adjustments['Loanda::1']).toEqual({ fidelity: 12, limit: null })
    })
  })

  describe('histórico', () => {
    it('registra um ajuste individual com os valores antes e depois', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')

      expect(store().history).toEqual([
        {
          at: NOW.toISOString(),
          by: 'Maria',
          action: 'ajuste_individual',
          tabela: 'Loanda',
          categoryCode: 1,
          before: { fidelity: null, limit: null },
          after: { fidelity: 12, limit: null },
        },
      ])
    })

    it('junta num evento só as digitações seguidas na mesma categoria', () => {
      store().setFidelityAdjustment('Loanda', 1, 1, 'Maria')
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      store().setFidelityAdjustment('Loanda', 1, 12.5, 'Maria')

      expect(store().history).toHaveLength(1)
      expect(store().history[0]).toMatchObject({
        before: { fidelity: null, limit: null },
        after: { fidelity: 12.5, limit: null },
      })
    })

    it('registra um evento por categoria alterada no ajuste em massa, com o valor anterior', () => {
      store().setFidelityAdjustment('Loanda', 1, 99, 'João')
      vi.setSystemTime(new Date(2026, 9, 2, 15, 0))

      store().applyBulkAdjustments(
        'Loanda',
        [
          { categoryCode: 1, fidelity: null, limit: 15 },
          { categoryCode: 2, fidelity: 10, limit: 15 },
        ],
        'Maria',
      )

      expect(store().history).toHaveLength(3)
      expect(store().history[1]).toMatchObject({
        by: 'Maria',
        action: 'ajuste_em_massa',
        categoryCode: 1,
        before: { fidelity: 99, limit: null },
        after: { fidelity: null, limit: 15 },
      })
    })

    it('não registra no ajuste em massa as categorias cujo valor não mudou', () => {
      const entries = [{ categoryCode: 1, fidelity: null, limit: 15 }]
      store().applyBulkAdjustments('Loanda', entries, 'Maria')
      store().applyBulkAdjustments('Loanda', entries, 'Maria')

      expect(store().history).toHaveLength(1)
    })

    it('registra a remoção com autor e remove o ajuste', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      vi.setSystemTime(new Date(2026, 9, 2, 16, 0))
      store().clearAdjustment('Loanda', 1, 'João')

      expect(store().adjustments).toEqual({})
      expect(store().history.at(-1)).toMatchObject({
        by: 'João',
        action: 'remocao',
        before: { fidelity: 12, limit: null },
        after: { fidelity: null, limit: null },
      })
    })

    it('desfazer um ajuste que não existe não gera evento', () => {
      store().clearAdjustment('Loanda', 1, 'Maria')
      expect(store().history).toEqual([])
    })
  })

  describe('limite do histórico', () => {
    it('recusa ajuste individual, em massa e remoção quando o histórico está cheio', () => {
      const adjustments = { 'Loanda::9': { fidelity: 5, limit: null } }
      useAdjustmentsStore.setState({ adjustments, history: fullHistory() })

      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      store().applyBulkAdjustments('Loanda', [{ categoryCode: 2, fidelity: 1, limit: 2 }], 'Maria')
      store().clearAdjustment('Loanda', 9, 'Maria')

      expect(store().adjustments).toEqual(adjustments)
      expect(store().history).toHaveLength(HISTORY_MAX_EVENTS)
    })

    it('recusa o lote inteiro do ajuste em massa quando só parte dele cabe', () => {
      useAdjustmentsStore.setState({ history: fullHistory().slice(0, HISTORY_MAX_EVENTS - 1) })

      store().applyBulkAdjustments(
        'Loanda',
        [
          { categoryCode: 1, fidelity: 1, limit: 2 },
          { categoryCode: 2, fidelity: 1, limit: 2 },
        ],
        'Maria',
      )

      expect(store().adjustments).toEqual({})
      expect(store().history).toHaveLength(HISTORY_MAX_EVENTS - 1)
    })

    it('esvaziar o histórico registra quem esvaziou e quantos eventos, sem mexer nos ajustes', () => {
      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      store().setFidelityAdjustment('Loanda', 2, 13, 'Maria')
      const adjustments = store().adjustments

      store().archiveHistory('João')

      expect(store().history).toEqual([])
      expect(store().lastArchive).toEqual({ at: NOW.toISOString(), by: 'João', eventCount: 2 })
      expect(store().adjustments).toEqual(adjustments)
    })

    it('não esvazia sem autor nem quando já está vazio', () => {
      store().archiveHistory('Maria')
      expect(store().lastArchive).toBeNull()

      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')
      store().archiveHistory('  ')
      expect(store().history).toHaveLength(1)
    })

    it('volta a aceitar ajustes depois de esvaziar um histórico cheio', () => {
      useAdjustmentsStore.setState({ history: fullHistory() })
      store().archiveHistory('Maria')

      store().setFidelityAdjustment('Loanda', 1, 12, 'Maria')

      expect(store().adjustments['Loanda::1']).toMatchObject({ fidelity: 12 })
      expect(store().history).toHaveLength(1)
    })
  })
})

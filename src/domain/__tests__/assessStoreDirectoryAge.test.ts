import { describe, expect, it } from 'vitest'
import { assessStoreDirectoryAge } from '../assessStoreDirectoryAge'

const STALE_AFTER_DAYS = 90

function assess(uploadedAt: Date | null, now: Date) {
  return assessStoreDirectoryAge(uploadedAt ? uploadedAt.toISOString() : null, now, STALE_AFTER_DAYS)
}

describe('assessStoreDirectoryAge', () => {
  it('retorna null quando não há data de upload registrada', () => {
    expect(assess(null, new Date(2026, 9, 2))).toBeNull()
  })

  it('retorna null para uma data inválida', () => {
    expect(assessStoreDirectoryAge('não é data', new Date(2026, 9, 2), STALE_AFTER_DAYS)).toBeNull()
  })

  it('upload feito hoje tem 0 dias e não está desatualizado', () => {
    expect(assess(new Date(2026, 9, 2, 8, 0), new Date(2026, 9, 2, 18, 0))).toEqual({
      daysSinceUpload: 0,
      isStale: false,
    })
  })

  it('conta dias de calendário, não blocos de 24 horas', () => {
    expect(assess(new Date(2026, 9, 1, 23, 0), new Date(2026, 9, 2, 8, 0))?.daysSinceUpload).toBe(1)
  })

  it('não está desatualizado um dia antes do limite', () => {
    expect(assess(new Date(2026, 0, 1), new Date(2026, 0, 1 + 89))).toEqual({
      daysSinceUpload: 89,
      isStale: false,
    })
  })

  it('está desatualizado exatamente no limite e depois dele', () => {
    expect(assess(new Date(2026, 0, 1), new Date(2026, 0, 1 + 90))).toEqual({
      daysSinceUpload: 90,
      isStale: true,
    })
    expect(assess(new Date(2026, 0, 1), new Date(2026, 0, 1 + 200))?.isStale).toBe(true)
  })

  it('não gera idade negativa se o upload estiver no futuro (relógio atrasado)', () => {
    expect(assess(new Date(2026, 9, 5), new Date(2026, 9, 2))).toEqual({ daysSinceUpload: 0, isStale: false })
  })
})

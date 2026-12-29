import { describe, expect, it } from 'vitest'
import { formatPercentage, formatPoints } from '../format'

describe('formatPercentage e formatPoints', () => {
  it('usam vírgula decimal', () => {
    expect(formatPercentage(20.34)).toBe('20,3%')
    expect(formatPoints(-3)).toBe('-3,0 p.p.')
  })

  it('mostram travessão quando não há valor', () => {
    expect(formatPercentage(null)).toBe('—')
    expect(formatPoints(null)).toBe('—')
  })
})

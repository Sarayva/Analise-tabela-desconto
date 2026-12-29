import { describe, expect, it } from 'vitest'
import { describeUploadDates, formatPercentage, formatPoints } from '../format'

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

describe('describeUploadDates', () => {
  it('mostra uma data só quando as planilhas são do mesmo dia', () => {
    expect(describeUploadDates('2026-12-29T12:00:00', '2026-12-29T15:00:00')).toBe('Planilhas enviadas em 29/12/2026')
  })

  it('mostra as duas datas quando são de dias diferentes', () => {
    expect(describeUploadDates('2026-12-29T12:00:00', '2026-11-03T12:00:00')).toBe(
      'Fidelidade enviada em 29/12/2026, Limite em 03/11/2026',
    )
  })
})

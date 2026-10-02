import { describe, expect, it } from 'vitest'
import { fileDateStamp } from '../fileDateStamp'

describe('fileDateStamp', () => {
  it('formata como AAAA-MM-DD com zero à esquerda', () => {
    expect(fileDateStamp(new Date(2026, 0, 5, 10, 0))).toBe('2026-01-05')
  })

  it('usa a data local, inclusive perto da meia-noite', () => {
    expect(fileDateStamp(new Date(2026, 9, 2, 23, 59))).toBe('2026-10-02')
    expect(fileDateStamp(new Date(2026, 9, 3, 0, 0))).toBe('2026-10-03')
  })
})

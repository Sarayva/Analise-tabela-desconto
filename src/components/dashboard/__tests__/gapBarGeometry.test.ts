import { describe, expect, it } from 'vitest'
import { baselinePosition, buildGapScale, gapBarGeometry } from '../gapBarGeometry'

describe('buildGapScale', () => {
  it('sempre inclui o zero', () => {
    expect(buildGapScale([4, 8])).toEqual({ min: 0, max: 8 })
    expect(buildGapScale([-3, -1])).toEqual({ min: -3, max: 0 })
  })

  it('aceita lista vazia', () => {
    expect(buildGapScale([])).toEqual({ min: 0, max: 0 })
  })
})

describe('gapBarGeometry', () => {
  it('parte da esquerda quando só há valores positivos', () => {
    expect(gapBarGeometry(4, { min: 0, max: 8 })).toEqual({ left: 0, width: 50 })
  })

  it('separa positivos e negativos pela linha do zero', () => {
    const scale = { min: -2, max: 8 }
    expect(baselinePosition(scale)).toBe(20)
    expect(gapBarGeometry(8, scale)).toEqual({ left: 20, width: 80 })
    expect(gapBarGeometry(-1, scale)).toEqual({ left: 10, width: 10 })
  })

  it('não desenha barra quando todos os GAPs são zero', () => {
    expect(gapBarGeometry(0, { min: 0, max: 0 })).toEqual({ left: 0, width: 0 })
  })
})

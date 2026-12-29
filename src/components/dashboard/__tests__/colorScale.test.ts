import { describe, expect, it } from 'vitest'
import { ABSENT_CELL_COLOR, DARK_PALETTE, divergingColor, readableTextColor, sequentialColor } from '../colorScale'

describe('sequentialColor', () => {
  it('retorna a cor de ausência para valor null', () => {
    expect(sequentialColor(null, 0, 100)).toBe(ABSENT_CELL_COLOR)
  })

  it('retorna o tom mais claro no mínimo e o mais escuro no máximo', () => {
    expect(sequentialColor(0, 0, 100)).toBe('#f0ebe9')
    expect(sequentialColor(100, 0, 100)).toBe('#3d3335')
  })
})

describe('divergingColor', () => {
  it('retorna a cor de ausência para valor null', () => {
    expect(divergingColor(null, 10)).toBe(ABSENT_CELL_COLOR)
  })

  it('retorna o meio neutro para valor zero', () => {
    expect(divergingColor(0, 10)).toBe('#f0ebe9')
  })

  it('usa o polo carvão para valores positivos e o polo vermelho para negativos', () => {
    expect(divergingColor(10, 10)).toBe('#5b5052')
    expect(divergingColor(-10, 10)).toBe('#dc3c3d')
  })
})

describe('paleta do tema escuro', () => {
  it('troca o meio neutro e inverte a escala de magnitude', () => {
    expect(divergingColor(0, 10, DARK_PALETTE)).toBe('#3b3536')
    expect(sequentialColor(0, 0, 100, DARK_PALETTE)).toBe('#3b3536')
    expect(sequentialColor(100, 0, 100, DARK_PALETTE)).toBe('#e9e2e0')
  })
})

describe('readableTextColor', () => {
  it('usa preto sobre fundo claro e branco sobre fundo escuro', () => {
    expect(readableTextColor('#f0ebe9')).toBe('#000000')
    expect(readableTextColor('#3d3335')).toBe('#ffffff')
    expect(readableTextColor('#3b3536')).toBe('#ffffff')
  })
})

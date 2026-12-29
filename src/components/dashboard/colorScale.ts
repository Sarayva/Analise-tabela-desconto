/**
 * Escalas de cor para os heatmaps, seguindo a paleta de referência do projeto:
 * sequencial (uma cor, claro->escuro) para magnitude, divergente (vermelho<->carvão,
 * meio neutro claro) para valores que podem ser negativos ou positivos. O vermelho
 * fica só para o lado do problema, como nas barras do Resumo.
 */

/** Sem dado não é uma cor da escala: a célula fica vazada, para não se confundir com um valor baixo ou zero. */
export const ABSENT_CELL_COLOR = 'transparent'

export interface HeatmapPalette {
  /** Magnitude: do valor mais baixo ao mais alto. O mais baixo se aproxima do fundo da tela. */
  sequential: [low: string, high: string]
  diverging: { negative: string; neutral: string; positive: string }
  /** Categoria presente: discreta, porque o que interessa nesse modo é a falha. */
  present: string
}

export const LIGHT_PALETTE: HeatmapPalette = {
  sequential: ['#f0ebe9', '#3d3335'],
  diverging: { negative: '#dc3c3d', neutral: '#f0ebe9', positive: '#5b5052' },
  present: '#ddd6d4',
}

export const DARK_PALETTE: HeatmapPalette = {
  sequential: ['#3b3536', '#e9e2e0'],
  diverging: { negative: '#e34948', neutral: '#3b3536', positive: '#a89c9e' },
  present: '#4a4243',
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)]
}

function toHexByte(value: number): string {
  return Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')
}

function interpolateHex(hexA: string, hexB: string, t: number): string {
  const clampedT = Math.min(1, Math.max(0, t))
  const [r1, g1, b1] = hexToRgb(hexA)
  const [r2, g2, b2] = hexToRgb(hexB)
  return `#${toHexByte(r1 + (r2 - r1) * clampedT)}${toHexByte(g1 + (g2 - g1) * clampedT)}${toHexByte(b1 + (b2 - b1) * clampedT)}`
}

/** Cor sequencial (uma cor, claro->escuro) para magnitude — ex.: percentual de desconto. */
export function sequentialColor(value: number | null, min: number, max: number, palette = LIGHT_PALETTE): string {
  if (value === null) return ABSENT_CELL_COLOR
  const [low, high] = palette.sequential
  if (max === min) return high
  return interpolateHex(low, high, (value - min) / (max - min))
}

/** Cor divergente (vermelho<->carvão, meio neutro) para valores que podem ser negativos ou positivos — ex.: GAP. */
export function divergingColor(value: number | null, maxAbsolute: number, palette = LIGHT_PALETTE): string {
  if (value === null) return ABSENT_CELL_COLOR
  const { negative, neutral, positive } = palette.diverging
  if (maxAbsolute === 0 || value === 0) return neutral
  const t = Math.min(1, Math.abs(value) / maxAbsolute)
  return interpolateHex(neutral, value > 0 ? positive : negative, t)
}

/** Preto ou branco, o que tiver mais contraste com o fundo (luminância relativa da WCAG). */
export function readableTextColor(backgroundHex: string): '#000000' | '#ffffff' {
  const [r, g, b] = hexToRgb(backgroundHex).map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff'
}

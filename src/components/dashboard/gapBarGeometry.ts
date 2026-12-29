export interface GapScale {
  min: number
  max: number
}

export interface BarGeometry {
  /** Início da barra, em % da largura da área do gráfico. */
  left: number
  /** Comprimento da barra, em % da largura da área do gráfico. */
  width: number
}

/** Escala comum a todas as barras. Sempre inclui o zero, para o comprimento ser proporcional ao GAP. */
export function buildGapScale(gaps: number[]): GapScale {
  return { min: Math.min(0, ...gaps), max: Math.max(0, ...gaps) }
}

/** Posição do zero na escala, em % — a linha de base de onde as barras partem. */
export function baselinePosition({ min, max }: GapScale): number {
  return max === min ? 0 : (Math.abs(min) / (max - min)) * 100
}

/** Barra que parte do zero: para a direita se o GAP é positivo, para a esquerda se é negativo. */
export function gapBarGeometry(gap: number, scale: GapScale): BarGeometry {
  const range = scale.max - scale.min
  const width = range === 0 ? 0 : (Math.abs(gap) / range) * 100
  const baseline = baselinePosition(scale)
  return { left: gap < 0 ? baseline - width : baseline, width }
}

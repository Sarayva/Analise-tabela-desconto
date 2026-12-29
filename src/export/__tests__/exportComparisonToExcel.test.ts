import { describe, expect, it } from 'vitest'
import { buildComparisonRows } from '../exportComparisonToExcel'

describe('buildComparisonRows', () => {
  it('põe uma coluna por tabela e diz quem dá o maior desconto', () => {
    const rows = buildComparisonRows(
      [
        { code: 1, description: 'GENERICOS', values: [6, 22], highestIn: ['Loanda'], difference: 16 },
        { code: 2, description: 'SIMILARES', values: [9, 9], highestIn: [], difference: 0 },
      ],
      ['Popular', 'Loanda'],
      'fidelidade',
    )
    expect(rows).toEqual([
      {
        Código: 1,
        Categoria: 'GENERICOS',
        'Maringá — Popular - Fidelidade (%)': 6,
        'Loanda - Fidelidade (%)': 22,
        'Diferença (p.p.)': 16,
        'Maior desconto': 'Loanda',
      },
      {
        Código: 2,
        Categoria: 'SIMILARES',
        'Maringá — Popular - Fidelidade (%)': 9,
        'Loanda - Fidelidade (%)': 9,
        'Diferença (p.p.)': 0,
        'Maior desconto': 'Iguais',
      },
    ])
  })
})

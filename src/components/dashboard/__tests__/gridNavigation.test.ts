import { describe, expect, it } from 'vitest'
import { findNextCell } from '../gridNavigation'

const FIDELITY = 0
const LIMIT = 1

function press(key: string, row: number, column: number, shiftKey = false) {
  return findNextCell({ row, column }, { key, shiftKey }, 2)
}

describe('findNextCell', () => {
  it('Enter e as setas verticais mudam de linha na mesma coluna', () => {
    expect(press('Enter', 3, LIMIT)).toEqual({ row: 4, column: LIMIT })
    expect(press('Enter', 3, LIMIT, true)).toEqual({ row: 2, column: LIMIT })
    expect(press('ArrowDown', 3, FIDELITY)).toEqual({ row: 4, column: FIDELITY })
    expect(press('ArrowUp', 3, FIDELITY)).toEqual({ row: 2, column: FIDELITY })
  })

  it('as setas laterais mudam de coluna e param nas pontas da linha', () => {
    expect(press('ArrowRight', 3, FIDELITY)).toEqual({ row: 3, column: LIMIT })
    expect(press('ArrowLeft', 3, LIMIT)).toEqual({ row: 3, column: FIDELITY })
    expect(press('ArrowRight', 3, LIMIT)).toEqual({ row: 3, column: LIMIT })
    expect(press('ArrowLeft', 3, FIDELITY)).toEqual({ row: 3, column: FIDELITY })
  })

  it('Tab vai para o lado e, no fim da linha, para o começo da seguinte', () => {
    expect(press('Tab', 3, FIDELITY)).toEqual({ row: 3, column: LIMIT })
    expect(press('Tab', 3, LIMIT)).toEqual({ row: 4, column: FIDELITY })
  })

  it('Shift+Tab faz o caminho de volta', () => {
    expect(press('Tab', 3, LIMIT, true)).toEqual({ row: 3, column: FIDELITY })
    expect(press('Tab', 3, FIDELITY, true)).toEqual({ row: 2, column: LIMIT })
  })

  it('passa da primeira linha para a página anterior', () => {
    expect(press('Tab', 0, FIDELITY, true)).toEqual({ row: -1, column: LIMIT })
    expect(press('ArrowUp', 0, LIMIT)).toEqual({ row: -1, column: LIMIT })
  })

  it('ignora as teclas de digitação', () => {
    expect(press('5', 3, FIDELITY)).toBeNull()
    expect(press('Backspace', 3, FIDELITY)).toBeNull()
  })
})

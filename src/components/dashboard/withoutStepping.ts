import type { KeyboardEvent, WheelEvent } from 'react'

/**
 * Propriedades de um campo numérico que só muda quando alguém digita. Sem elas,
 * a rodinha do mouse e as setas somam ou tiram um passo do valor, e o desconto
 * muda sem ninguém perceber.
 */
export const withoutStepping = {
  // Sem o foco, o campo ignora a rodinha e a página rola normalmente.
  onWheel: (event: WheelEvent<HTMLInputElement>) => event.currentTarget.blur(),
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') event.preventDefault()
  },
}

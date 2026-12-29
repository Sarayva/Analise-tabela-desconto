import { MARINGA_TABELAS } from '../config/tabelas'

/** Se a tabela é de uma cidade de fora — senão, é uma tabela interna de Maringá. */
export function isOutOfTownTabela(tabela: string): boolean {
  return !(MARINGA_TABELAS as readonly string[]).includes(tabela)
}

/**
 * Nome de exibição de uma tabela de desconto (`DiscountRecord.city`). Para as
 * cidades de fora, a tabela já É o nome da cidade. As tabelas internas de
 * Maringá (Flex, Popular, Prime...) ganham o prefixo "Maringá — " pra não
 * aparecerem como se fossem cidades.
 */
export function tabelaDisplayLabel(tabela: string): string {
  return isOutOfTownTabela(tabela) ? tabela : `Maringá — ${tabela}`
}

/** Ordem alfabética pelo nome que aparece na tela. */
export function compareTabelas(a: string, b: string): number {
  return tabelaDisplayLabel(a).localeCompare(tabelaDisplayLabel(b), 'pt-BR')
}

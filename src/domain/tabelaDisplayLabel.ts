import { OUT_OF_TOWN_CITIES } from '../config/outOfTownCities'

/** Se a tabela é de uma das cidades de fora — senão, é uma tabela interna de Maringá. */
export function isOutOfTownTabela(tabela: string): boolean {
  return (OUT_OF_TOWN_CITIES as readonly string[]).includes(tabela)
}

/**
 * Nome de exibição de uma tabela de desconto (`DiscountRecord.city`). Para as
 * 10 cidades de fora, a tabela já É o nome da cidade. Para as tabelas
 * internas de Maringá (Flex, Popular, Popular Plus, Prime, Prime Plus...),
 * prefixa com "Maringá — " pra não aparecerem como se fossem cidades — foi
 * justamente o que o usuário reportou ao ver "Flex"/"Popular" misturados com
 * nomes de cidade de verdade num filtro.
 */
export function tabelaDisplayLabel(tabela: string): string {
  return isOutOfTownTabela(tabela) ? tabela : `Maringá — ${tabela}`
}

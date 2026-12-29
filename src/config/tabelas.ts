/**
 * Grafia de exibição das cidades com tabela de desconto própria. A planilha
 * escreve em maiúsculas ("PAIÇANDU"); o nome daqui também é a chave dos
 * ajustes já salvos no navegador, então mudar uma grafia os desconecta.
 */
export const OUT_OF_TOWN_CITIES = [
  'Loanda',
  'Jandaia',
  'Mandaguari',
  'Marialva',
  'Paiçandu',
  'Paranavai',
  'Porto Rico',
  'Sarandi',
  'Tapejara',
  'Terra Boa',
] as const

/**
 * Tabelas de desconto das lojas de Maringá, sem o "MARINGA" que a planilha
 * põe no fim de algumas. Uma tabela fora das duas listas é tratada como uma
 * cidade nova, com o nome que estiver na planilha.
 */
export const MARINGA_TABELAS = [
  'Flex',
  'Inauguração',
  'Popular',
  'Popular Plus',
  'Prime',
  'Prime Plus',
] as const

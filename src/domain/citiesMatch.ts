import { normalizeCityName } from './normalizeCityName'

/**
 * Compara dois nomes de cidade tolerando diferenças de acento/caixa (ex.:
 * "Paranavaí" x "Paranavai") e forma completa x abreviada (ex.: "Jandaia do
 * Sul" x "Jandaia") — a lista oficial de lojas é escrita livremente pelo
 * usuário e não precisa bater caractere a caractere com o nome da aba do
 * arquivo de desconto para ser reconhecida como a mesma cidade.
 */
export function citiesMatch(a: string, b: string): boolean {
  const normalizedA = normalizeCityName(a)
  const normalizedB = normalizeCityName(b)
  return (
    normalizedA === normalizedB ||
    normalizedA.startsWith(`${normalizedB} `) ||
    normalizedB.startsWith(`${normalizedA} `)
  )
}

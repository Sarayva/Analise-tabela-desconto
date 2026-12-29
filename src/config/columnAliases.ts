import type { SourceFile } from '../domain/types'

/**
 * Nomes aceitos para cada coluna da planilha. A comparação ignora acento,
 * caixa e pontuação (ver `normalizeHeader.ts`).
 */
export const CATEGORY_CODE_HEADERS = ['codigo', 'cod', 'cod categoria', 'codigo categoria', 'codigo da categoria']

export const CATEGORY_DESCRIPTION_HEADERS = [
  'descricao da categoria',
  'descricao categoria',
  'descricao',
  'categoria',
]

/** Coluna do percentual que entra na análise, em cada aba de desconto. */
export const PERCENTAGE_HEADERS: Record<SourceFile, string[]> = {
  fidelidade: ['desc padrao', 'percentual desc padrao', 'desconto fidelidade', 'desconto padrao', 'fidelidade'],
  limite: ['desc limite', 'percentual desc limite', 'desconto limite', 'limite'],
}

/** Nome da coluna de percentual como está na planilha, para as mensagens de erro. */
export const PERCENTAGE_LABEL: Record<SourceFile, string> = {
  fidelidade: '% Desc. padrão',
  limite: '% Desc. Limite',
}

/** Só existe na aba FIDELIDADE. Não entra no cálculo do GAP, só na conferência. */
export const MAX_PERCENTAGE_HEADERS = ['desc max', 'percentual desc max', 'desconto maximo']

export const STORE_CODE_HEADERS = ['loja', 'cod loja', 'codigo loja', 'codigo da loja']
export const STORE_TABELA_HEADERS = ['tabela']
export const STORE_FIDELITY_CODE_HEADERS = ['cod fidelidade', 'codigo fidelidade']
export const STORE_LIMIT_CODE_HEADERS = ['cod limite', 'codigo limite']
export const STORE_NAME_HEADERS = ['nome', 'nome da loja', 'nome loja', 'nome da filial']

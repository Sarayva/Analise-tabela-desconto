import { err, ok, type Result } from '../domain/result'
import type { StoreDirectoryEntry } from '../domain/types'

export interface StoreDirectoryError {
  code: 'arquivo_vazio' | 'linha_invalida' | 'nenhuma_loja'
  message: string
}

/** Uma linha "código - nome", com ou sem a cidade como terceiro segmento. */
const STORE_LINE = /^(\d+)\s*-\s*(.+)$/

/**
 * Lê a lista oficial de lojas — fonte de verdade da cidade real de cada
 * loja, independente do que estiver atribuído dentro dos arquivos de
 * desconto. Aceita dois formatos, linha a linha (podem aparecer misturados
 * no mesmo arquivo):
 *  - Agrupado por cidade: uma linha só com o nome da cidade, seguida das
 *    lojas daquela cidade no formato "código - nome" (ex.: "Maringá" seguida
 *    de "002 - CERRO AZUL"). Linhas em branco são só separadores visuais
 *    entre grupos, não têm significado.
 *  - Plano: "código - nome - cidade" numa única linha (ex.: "055 - LOANDA -
 *    Loanda").
 */
export function parseStoreDirectory(text: string): Result<StoreDirectoryEntry[], StoreDirectoryError> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    return err({ code: 'arquivo_vazio', message: 'O arquivo de lojas não contém nenhuma linha.' })
  }

  const entries: StoreDirectoryEntry[] = []
  const invalidLines: string[] = []
  let currentCity: string | null = null

  for (const line of lines) {
    const storeMatch = line.match(STORE_LINE)

    if (!storeMatch) {
      // Não começa com "número - ...": é o cabeçalho de um novo grupo de cidade.
      currentCity = line
      continue
    }

    const code = Number(storeMatch[1])
    const parts = line.split(' - ')

    if (parts.length >= 3) {
      // Formato plano: "código - nome - cidade" numa única linha.
      const city = parts[parts.length - 1].trim()
      const label = parts.slice(1, -1).join(' - ').trim()
      if (!Number.isFinite(code) || !label || !city) {
        invalidLines.push(line)
        continue
      }
      entries.push({ code, label, city })
      continue
    }

    // Formato agrupado: "código - nome", pertence ao cabeçalho de cidade mais recente.
    const label = storeMatch[2].trim()
    if (!Number.isFinite(code) || !label || !currentCity) {
      invalidLines.push(line)
      continue
    }
    entries.push({ code, label, city: currentCity })
  }

  if (invalidLines.length > 0) {
    return err({
      code: 'linha_invalida',
      message: `${invalidLines.length} linha(s) não seguem o formato esperado (uma linha de cidade seguida de "código - nome", ou "código - nome - cidade" numa única linha): ${invalidLines.slice(0, 3).join(' | ')}${invalidLines.length > 3 ? ' ...' : ''}`,
    })
  }

  // Um texto qualquer é lido como nomes de cidade, sem erro. Aceitar a lista
  // vazia que sobra apagaria a base de lojas já salva.
  if (entries.length === 0) {
    return err({
      code: 'nenhuma_loja',
      message: 'Nenhuma loja foi encontrada no arquivo. Confira se cada loja está em uma linha como "055 - LOANDA - Loanda".',
    })
  }

  return ok(entries)
}

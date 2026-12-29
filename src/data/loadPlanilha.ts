import { PLANILHA_EXTENSIONS } from '../config/fileFormat'
import { err, type Result } from '../domain/result'
import { parsePlanilha, type ParsedPlanilha, type PlanilhaStructureError } from './parsePlanilha'
import { readPlanilha } from './readPlanilha'
import type { SheetGrid } from './sheetGrid'
import { hasAcceptedExtension } from './validateFileExtension'

export type PlanilhaLoadError =
  | PlanilhaStructureError
  | { code: 'extensao_invalida'; message: string }
  | { code: 'arquivo_corrompido'; message: string }

/** Ponto único que une a leitura do arquivo (I/O) e a interpretação da planilha (regra pura). */
export async function loadPlanilha(file: File): Promise<Result<ParsedPlanilha, PlanilhaLoadError>> {
  if (!hasAcceptedExtension(file.name, PLANILHA_EXTENSIONS)) {
    return err({
      code: 'extensao_invalida',
      message: `"${file.name}" não é um arquivo .xlsx. No Excel, use Salvar como e escolha "Pasta de Trabalho do Excel (.xlsx)".`,
    })
  }

  let sheets: SheetGrid[]
  try {
    sheets = await readPlanilha(await file.arrayBuffer())
  } catch {
    // O conteúdo enviado não é confiável: a biblioteca pode lançar exceção
    // para um arquivo truncado ou com senha.
    return err({
      code: 'arquivo_corrompido',
      message: `Não foi possível ler "${file.name}". O arquivo pode estar corrompido ou protegido por senha.`,
    })
  }

  return parsePlanilha(sheets)
}

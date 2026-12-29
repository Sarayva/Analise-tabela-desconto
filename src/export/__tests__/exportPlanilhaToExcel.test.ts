import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as XLSX from 'xlsx'
import { planilhaFile, samplePlanilha } from '../../data/__tests__/planilhaFixture'
import { loadPlanilha } from '../../data/loadPlanilha'
import type { Adjustment } from '../../domain/types'
import { downloadFile } from '../downloadFile'
import { exportPlanilhaToExcel } from '../exportPlanilhaToExcel'
import { patchSheetXml, patchXlsx } from '../patchXlsx'

vi.mock('../downloadFile', () => ({ downloadFile: vi.fn() }))
const downloadFileMock = vi.mocked(downloadFile)

async function exportWith(adjustments: Record<string, Adjustment>, file = planilhaFile()) {
  const planilha = await loadPlanilha(file)
  if (!planilha.ok) throw new Error(planilha.error.message)
  await exportPlanilhaToExcel(file, planilha.value, adjustments)
  const [content, fileName] = downloadFileMock.mock.calls.at(-1)!
  const workbook = XLSX.read(content, { type: 'array' })
  return { content, fileName, cell: (sheet: string, ref: string) => workbook.Sheets[sheet][ref]?.v }
}

describe('exportPlanilhaToExcel', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 29, 10, 0))
    downloadFileMock.mockClear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('troca só os valores ajustados', async () => {
    const { cell } = await exportWith({
      'Loanda::418': { fidelity: 12.5, limit: null },
      'Flex::530': { fidelity: null, limit: 9 },
    })

    expect(cell('FIDELIDADE', 'C3')).toBe(12.5)
    expect(cell('LIMITE', 'C4')).toBe(9)
    expect(cell('FIDELIDADE', 'H3')).toBe(15)
    expect(cell('LIMITE', 'G3')).toBe(20)
    expect(cell('LOJAS', 'A2')).toBe(55)
  })

  it('leva o "% Desc. máx." junto quando ele era igual ao padrão, e não mexe quando era diferente', async () => {
    const { cell } = await exportWith({
      'Loanda::418': { fidelity: 12, limit: null },
      'Loanda::530': { fidelity: 6, limit: null },
    })
    expect(cell('FIDELIDADE', 'D3')).toBe(12)
    expect(cell('FIDELIDADE', 'C4')).toBe(6)
    expect(cell('FIDELIDADE', 'D4')).toBe(5)
  })

  it('acrescenta no fim da tabela a categoria que só existia do outro lado', async () => {
    const { cell } = await exportWith({ 'Flex::819': { fidelity: null, limit: 14 } })
    expect([cell('LIMITE', 'A5'), cell('LIMITE', 'B5'), cell('LIMITE', 'C5')]).toEqual([819, 'CONTROLADO', 14])
  })

  it('acrescenta nas duas abas a categoria que a tabela não tinha em nenhuma, na ordem e com o máximo igual ao padrão', async () => {
    const { cell, content } = await exportWith({
      'Loanda::819': { fidelity: 9, limit: 14 },
      'Flex::819': { fidelity: null, limit: 13 },
    })

    expect(['A5', 'B5', 'C5', 'D5'].map((ref) => cell('FIDELIDADE', ref))).toEqual([819, 'CONTROLADO', 9, 9])
    expect(['E5', 'F5', 'G5'].map((ref) => cell('LIMITE', ref))).toEqual([819, 'CONTROLADO', 14])
    expect(['A5', 'B5', 'C5'].map((ref) => cell('LIMITE', ref))).toEqual([819, 'CONTROLADO', 13])
    // A tabela ao lado, que já tinha a categoria nessa mesma linha, não muda.
    expect(['F5', 'G5', 'H5', 'I5'].map((ref) => cell('FIDELIDADE', ref))).toEqual([819, 'CONTROLADO', 9, 9])

    const reloaded = await loadPlanilha(new File([content], 'TABELAS.xlsx'))
    const loanda = reloaded.ok && reloaded.value.entries.limite.filter(({ city }) => city === 'Loanda')
    expect(loanda).toMatchObject([{ categoryCode: 418 }, { categoryCode: 530 }, { categoryCode: 819, percentage: 14 }])
  })

  it('ignora o ajuste de uma categoria que nenhuma tabela da planilha tem', async () => {
    const { cell } = await exportWith({ 'Loanda::999': { fidelity: 9, limit: 14 } })
    expect(cell('FIDELIDADE', 'A5')).toBeUndefined()
    expect(cell('LIMITE', 'E5')).toBeUndefined()
  })

  it('gera um arquivo que o próprio painel lê de volta com os valores novos', async () => {
    const { content, fileName } = await exportWith({ 'Loanda::530': { fidelity: 6, limit: null } })
    expect(fileName).toBe('TABELAS-2026-12-29.xlsx')

    const reloaded = await loadPlanilha(new File([content], fileName))
    const entry = reloaded.ok && reloaded.value.entries.fidelidade.find(({ city, categoryCode }) => city === 'Loanda' && categoryCode === 530)
    expect(entry).toMatchObject({ percentage: 6 })
  })

  it('troca a data do nome em vez de acumular', async () => {
    const { fileName } = await exportWith({}, planilhaFile(samplePlanilha(), 'TABELAS-2026-11-03.xlsx'))
    expect(fileName).toBe('TABELAS-2026-12-29.xlsx')
  })
})

describe('patchSheetXml', () => {
  const xml =
    '<worksheet><cols><col min="1" max="1"/></cols><dimension ref="A1:C2"/><sheetData>' +
    '<row r="1" spans="1:3"><c r="A1" s="4" t="inlineStr"><is><t>a &amp; b</t></is></c><c r="C1" s="7"/></row>' +
    '<row r="3"><c r="A3"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>'

  it('mantém o estilo da célula e deixa o resto do XML como estava', () => {
    const result = patchSheetXml(xml, [{ row: 0, column: 2, value: 5 }])
    expect(result).toEqual({
      xml: xml.replace(' spans="1:3"', '').replace('<c r="C1" s="7"/>', '<c r="C1" s="7"><v>5</v></c>'),
      replacedFormula: false,
    })
  })

  it('cria células e linhas na ordem certa e escapa o texto', () => {
    const result = patchSheetXml(xml, [
      { row: 0, column: 1, value: 'x < y' },
      { row: 1, column: 0, value: 1 },
      { row: 4, column: 0, value: 2 },
    ]).xml
    expect(result).toContain('</c><c r="B1" t="inlineStr"><is><t xml:space="preserve">x &lt; y</t></is></c><c r="C1"')
    expect(result).toContain('</row><row r="2"><c r="A2"><v>1</v></c></row><row r="3">')
    expect(result).toContain('<row r="5"><c r="A5"><v>2</v></c></row></sheetData>')
    expect(result).toContain('<dimension ref="A1:C5"/>')
  })

  it('avisa quando a célula trocada tinha fórmula', () => {
    expect(patchSheetXml(xml, [{ row: 2, column: 0, value: 9 }]).replacedFormula).toBe(true)
  })
})

describe('patchXlsx', () => {
  it('falha em vez de entregar um arquivo sem o ajuste', async () => {
    const content = await planilhaFile().arrayBuffer()
    await expect(patchXlsx(content, new Map([['OUTRA', [{ row: 0, column: 0, value: 1 }]]]))).rejects.toThrow('OUTRA')
  })
})

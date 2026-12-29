import { describe, expect, it } from 'vitest'
import { loadPlanilha } from '../loadPlanilha'
import { parsePlanilha } from '../parsePlanilha'
import type { SheetGrid } from '../sheetGrid'
import { fidelitySheet, limitSheet, planilhaFile, samplePlanilha, storeSheet } from './planilhaFixture'

function parse(sheets: SheetGrid[]) {
  const result = parsePlanilha(sheets)
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}

function parseError(sheets: SheetGrid[]) {
  const result = parsePlanilha(sheets)
  if (result.ok) throw new Error('A planilha deveria ser recusada')
  return result.error
}

describe('parsePlanilha', () => {
  it('lê todas as tabelas lado a lado e as liga pelo código, mesmo com o nome digitado errado', () => {
    const { entries, tabelas } = parse(samplePlanilha())

    expect(tabelas.map(({ name, fidelityCode, limitCode }) => [name, fidelityCode, limitCode])).toEqual([
      ['Flex', 2446, 2448],
      ['Loanda', 2225, 2226],
    ])
    expect(entries.fidelidade.map((entry) => [entry.city, entry.categoryCode, entry.percentage])).toEqual([
      ['Loanda', 418, 17],
      ['Loanda', 530, 8],
      ['Flex', 418, 15],
      ['Flex', 530, 5],
      ['Flex', 819, 9],
    ])
    expect(entries.limite.filter((entry) => entry.city === 'Loanda').map((entry) => entry.percentage)).toEqual([20, 6])
  })

  it('não conta como linha ignorada o espaço vazio abaixo das tabelas menores', () => {
    expect(parse(samplePlanilha()).skippedRows).toEqual({ fidelidade: 0, limite: 0, lojas: 0 })
  })

  it('conta as linhas incompletas em vez de descartá-las em silêncio', () => {
    const [, limit] = samplePlanilha()
    const { entries, skippedRows } = parse([
      fidelitySheet([{ title: '2225 - LOANDA', rows: [[418, 'ANALGESICO', 17, 17], [530, 'SIMILAR', null, 5]] }]),
      limit,
      storeSheet([[55, 'LOANDA', 2225, 2226], [9, 'FLEX MARINGA', 2446, null]]),
    ])

    expect(entries.fidelidade).toHaveLength(1)
    expect(skippedRows).toEqual({ fidelidade: 1, limite: 0, lojas: 1 })
  })

  it('usa o nome conhecido da loja, ou o da coluna Nome quando ela existe', () => {
    const [fidelity, limit, stores] = samplePlanilha()
    expect(parse([fidelity, limit, stores]).stores[0]).toEqual({
      storeCode: 55,
      storeName: 'LOANDA',
      city: 'Loanda',
      tabela: 'Loanda',
    })

    const withNames: SheetGrid = {
      sheetName: 'LOJAS',
      rows: [
        ['Loja', 'Tabela', 'Cód. Fidelidade', 'Cód. Limite', 'Nome'],
        [55, 'LOANDA', 2225, 2226, 'LOANDA CENTRO'],
        [999, 'FLEX MARINGA', 2446, 2448, null],
      ],
    }
    expect(parse([fidelity, limit, withNames]).stores.map((store) => store.storeName)).toEqual([
      'LOANDA CENTRO',
      'nome não cadastrado',
    ])
  })

  it('explica qual aba falta', () => {
    const [fidelity, limit] = samplePlanilha()
    const error = parseError([fidelity, { ...limit, sheetName: 'Plan2' }])
    expect(error.code).toBe('aba_ausente')
    expect(error.message).toContain('as abas LIMITE e LOJAS')
    expect(error.message).toContain('FIDELIDADE, Plan2')
  })

  it('aceita o nome da aba em minúsculas', () => {
    expect(parsePlanilha(samplePlanilha().map((sheet) => ({ ...sheet, sheetName: sheet.sheetName.toLowerCase() }))).ok).toBe(true)
  })

  it('recusa título sem código, coluna faltando e código de tabela repetido', () => {
    const [fidelity, limit, stores] = samplePlanilha()
    const row = [418, 'ANALGESICO', 17, 17]

    expect(parseError([fidelitySheet([{ title: 'LOANDA', rows: [row] }]), limit, stores]).code).toBe('titulo_invalido')
    expect(
      parseError([
        fidelitySheet([
          { title: '2225 - LOANDA', rows: [row] },
          { title: '2225 - SARANDI', rows: [row] },
        ]),
        limit,
        stores,
      ]).code,
    ).toBe('tabela_repetida')

    const withoutPercentage = {
      ...limit,
      rows: limit.rows.map((cells, index) => (index === 1 ? cells.map((cell) => (cell === '% Desc. Limite' ? 'Outro' : cell)) : cells)),
    }
    const error = parseError([fidelity, withoutPercentage, stores])
    expect(error.code).toBe('coluna_ausente')
    expect(error.message).toContain('2448 - FLEX MARINGA')
  })

  it('recusa uma aba de desconto sem nenhum dado', () => {
    const [fidelity, , stores] = samplePlanilha()
    expect(parseError([fidelity, limitSheet([{ title: '2226 - LOANDA', rows: [] }]), stores]).code).toBe('sem_dados')
  })
})

describe('loadPlanilha', () => {
  it('lê um .xlsx de verdade', async () => {
    const result = await loadPlanilha(planilhaFile())
    expect(result.ok && result.value.tabelas).toHaveLength(2)
  })

  it('mantém as posições certas quando a primeira linha ou coluna da aba está vazia', async () => {
    const shifted = samplePlanilha().map(({ sheetName, rows }) => ({
      sheetName,
      rows: [[], ...rows.map((row) => [null, ...row])],
    }))
    const result = await loadPlanilha(planilhaFile(shifted))
    expect(result.ok && result.value.blocks.fidelidade[0]).toMatchObject({
      columns: { categoryCode: 1, percentage: 3 },
      rows: [{ rowIndex: 3 }, { rowIndex: 4 }],
    })
  })

  it('recusa outro formato e arquivo corrompido', async () => {
    const wrongFormat = await loadPlanilha(planilhaFile(samplePlanilha(), 'tabelas.csv'))
    expect(!wrongFormat.ok && wrongFormat.error.code).toBe('extensao_invalida')

    const broken = await loadPlanilha(new File([new Uint8Array([0x50, 0x4b, 3, 4, 0, 0])], 'tabelas.xlsx'))
    expect(!broken.ok && broken.error.code).toBe('arquivo_corrompido')
  })
})

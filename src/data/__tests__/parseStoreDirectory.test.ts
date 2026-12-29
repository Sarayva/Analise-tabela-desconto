import { describe, expect, it } from 'vitest'
import { parseStoreDirectory } from '../parseStoreDirectory'

describe('parseStoreDirectory', () => {
  it('parseia linhas no formato "código - nome - cidade"', () => {
    const result = parseStoreDirectory('055 - LOANDA - Loanda\n008 - SARANDI - Sarandi')

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toEqual([
      { code: 55, label: 'LOANDA', city: 'Loanda' },
      { code: 8, label: 'SARANDI', city: 'Sarandi' },
    ])
  })

  it('ignora linhas em branco', () => {
    const result = parseStoreDirectory('055 - LOANDA - Loanda\n\n\n008 - SARANDI - Sarandi\n')

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(2)
  })

  it('lida com nome de loja que contém hífen', () => {
    const result = parseStoreDirectory('016 - PAIÇANDU 1 - Paiçandu')

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value[0]).toEqual({ code: 16, label: 'PAIÇANDU 1', city: 'Paiçandu' })
  })

  it('retorna erro para arquivo vazio', () => {
    const result = parseStoreDirectory('   \n  \n')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('arquivo_vazio')
  })

  it('retorna erro para uma linha "código - nome" sem cabeçalho de cidade antes dela', () => {
    const result = parseStoreDirectory('002 - CERRO AZUL')

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('linha_invalida')
    expect(result.error.message).toContain('002 - CERRO AZUL')
  })

  describe('formato agrupado por cidade (cabeçalho + "código - nome")', () => {
    it('associa cada loja ao cabeçalho de cidade mais recente', () => {
      const result = parseStoreDirectory(
        ['Maringá', '002 - CERRO AZUL', '003 - BORBA GATO', '', 'Sarandi', '008 - SARANDI'].join('\n'),
      )

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual([
        { code: 2, label: 'CERRO AZUL', city: 'Maringá' },
        { code: 3, label: 'BORBA GATO', city: 'Maringá' },
        { code: 8, label: 'SARANDI', city: 'Sarandi' },
      ])
    })

    it('aceita os dois formatos misturados no mesmo arquivo', () => {
      const result = parseStoreDirectory(['Maringá', '002 - CERRO AZUL', '055 - LOANDA - Loanda'].join('\n'))

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual([
        { code: 2, label: 'CERRO AZUL', city: 'Maringá' },
        { code: 55, label: 'LOANDA', city: 'Loanda' },
      ])
    })

    it('cidade com nome composto (ex.: "Jandaia do Sul") funciona como cabeçalho', () => {
      const result = parseStoreDirectory(['Jandaia do Sul', '049 - JANDAIA DO SUL'].join('\n'))

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual([{ code: 49, label: 'JANDAIA DO SUL', city: 'Jandaia do Sul' }])
    })
  })

  it('recusa um texto sem nenhuma loja, para não substituir a base salva por uma vazia', () => {
    const result = parseStoreDirectory('Maringá\nLoanda')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('nenhuma_loja')
  })
})

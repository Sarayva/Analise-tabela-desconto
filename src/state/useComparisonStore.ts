import { create } from 'zustand'
import type { SourceFile } from '../domain/types'

interface ComparisonState {
  /** Tabelas escolhidas em Comparar tabelas, na ordem da escolha. */
  tabelas: string[]
  side: SourceFile
  addTabela: (tabela: string) => void
  removeTabela: (tabela: string) => void
  setSide: (side: SourceFile) => void
}

/** Fica fora da tela para a escolha não se perder ao passar por outra aba. */
export const useComparisonStore = create<ComparisonState>((set) => ({
  tabelas: [],
  side: 'fidelidade',
  addTabela: (tabela) =>
    set((state) => (state.tabelas.includes(tabela) ? state : { tabelas: [...state.tabelas, tabela] })),
  removeTabela: (tabela) => set((state) => ({ tabelas: state.tabelas.filter((item) => item !== tabela) })),
  setSide: (side) => set({ side }),
}))

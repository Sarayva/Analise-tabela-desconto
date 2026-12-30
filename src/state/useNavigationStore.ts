import { create } from 'zustand'
import { useFilterStore } from './useFilterStore'

export type AppSection =
  | 'resumo'
  | 'comparar-tabelas'
  | 'ranking-cidades'
  | 'analise-categoria'
  | 'matriz'
  | 'categorias-ausentes'
  | 'tabela-detalhada'
  | 'ajuste-em-massa'
  | 'conferencia'
  | 'upload'

export type AppScreen = 'resumo' | 'comparar' | 'corrigir' | 'dados'

export interface SectionInfo {
  id: AppSection
  label: string
}

export interface ScreenInfo {
  id: AppScreen
  label: string
  description: string
  /** Abas da tela, na ordem de exibição. A primeira é a que abre pelo menu. */
  sections: [SectionInfo, ...SectionInfo[]]
}

export const APP_SCREENS: ScreenInfo[] = [
  {
    id: 'resumo',
    label: 'Resumo',
    description: 'O que precisa de atenção',
    sections: [{ id: 'resumo', label: 'Resumo' }],
  },
  {
    id: 'comparar',
    label: 'Comparar',
    description: 'Cidades e categorias',
    sections: [
      { id: 'comparar-tabelas', label: 'Comparar tabelas' },
      { id: 'ranking-cidades', label: 'Cidades' },
      { id: 'analise-categoria', label: 'Categorias' },
      { id: 'matriz', label: 'Matriz' },
    ],
  },
  {
    id: 'corrigir',
    label: 'Corrigir',
    description: 'Ajustar e exportar',
    sections: [
      { id: 'tabela-detalhada', label: 'Tabela detalhada' },
      { id: 'categorias-ausentes', label: 'Categorias ausentes' },
      { id: 'ajuste-em-massa', label: 'Ajuste em massa' },
      { id: 'conferencia', label: 'Conferência' },
    ],
  },
  {
    id: 'dados',
    label: 'Dados',
    description: 'Envio da planilha',
    sections: [{ id: 'upload', label: 'Envio da planilha' }],
  },
]

/** Para onde vão o botão "Início" e o logo do menu. */
export const HOME_SECTION: AppSection = 'resumo'

/** Tela do menu a que uma aba pertence. */
export function findScreenOfSection(section: AppSection): ScreenInfo {
  const screen = APP_SCREENS.find((candidate) => candidate.sections.some(({ id }) => id === section))
  if (!screen) throw new Error(`A seção "${section}" não pertence a nenhuma tela do menu.`)
  return screen
}

interface NavigationState {
  activeSection: AppSection
  setActiveSection: (section: AppSection) => void
  /** A Tabela detalhada foi aberta para resolver o que falta, e começa mostrando só isso. */
  startsWithPending: boolean
  /** Abre a Tabela detalhada só com o que ainda falta corrigir. */
  openPendingCorrections: () => void
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  activeSection: 'upload',
  setActiveSection: (section) => {
    // Em Corrigir a situação é a da planilha enviada; no resto, a de depois dos
    // ajustes. Levado para fora, o filtro esconderia quase tudo do Resumo.
    const isLeavingCorrection =
      findScreenOfSection(get().activeSection).id === 'corrigir' && findScreenOfSection(section).id !== 'corrigir'
    if (isLeavingCorrection) useFilterStore.getState().setSituation(null)
    set({ activeSection: section, startsWithPending: false })
  },
  startsWithPending: false,
  openPendingCorrections: () => {
    // O filtro de situação olha a planilha enviada e esconderia as inconsistências criadas por ajuste.
    useFilterStore.getState().setSituation(null)
    set({ activeSection: 'tabela-detalhada', startsWithPending: true })
  },
}))

import { create } from 'zustand'

export type AppSection =
  | 'upload'
  | 'visao-geral'
  | 'ranking-cidades'
  | 'analise-categoria'
  | 'matriz'
  | 'categorias-ausentes'
  | 'tabela-detalhada'
  | 'ajuste-em-massa'
  | 'configuracoes'

export interface SectionInfo {
  id: AppSection
  label: string
  description: string
}

export const APP_SECTIONS: SectionInfo[] = [
  { id: 'upload', label: 'Upload e validação', description: 'Arquivos e qualidade dos dados' },
  { id: 'visao-geral', label: 'Visão geral', description: 'GAP por loja' },
  { id: 'ranking-cidades', label: 'Ranking de cidades', description: 'Comparação entre cidades' },
  { id: 'analise-categoria', label: 'Análise por categoria', description: 'GAP por categoria' },
  { id: 'matriz', label: 'Matriz Cidade × Categoria', description: 'Heatmap e presença' },
  { id: 'categorias-ausentes', label: 'Categorias ausentes', description: 'Lacunas entre cidades' },
  { id: 'tabela-detalhada', label: 'Tabela detalhada', description: 'Todos os registros' },
  { id: 'ajuste-em-massa', label: 'Ajuste em massa', description: 'Definir um GAP pra tabela inteira' },
  { id: 'configuracoes', label: 'Configurações', description: 'Base de lojas (código, nome, cidade)' },
]

interface NavigationState {
  activeSection: AppSection
  setActiveSection: (section: AppSection) => void
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeSection: 'upload',
  setActiveSection: (section) => set({ activeSection: section }),
}))

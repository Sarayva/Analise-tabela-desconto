import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthorState {
  authorName: string
  setAuthorName: (name: string) => void
}

/**
 * Nome de quem está usando o app, informado na tela de Configurações e
 * gravado em cada ajuste manual. O app não tem login: é uma identificação
 * declarada pela própria pessoa, salva só neste navegador — não é verificada.
 */
export const useAuthorStore = create<AuthorState>()(
  persist(
    (set) => ({
      authorName: '',
      setAuthorName: (name) => set({ authorName: name }),
    }),
    { name: 'discount-analyzer-author' },
  ),
)

/** Nome pronto para uso (sem espaços nas pontas). String vazia = ainda não informado. */
export function useAuthorName(): string {
  return useAuthorStore((state) => state.authorName.trim())
}

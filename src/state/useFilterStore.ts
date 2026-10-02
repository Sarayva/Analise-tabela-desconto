import { create } from 'zustand'
import type { SituationFilterValue } from '../domain/filterRecords'
import type { CityFilterSelection } from '../domain/resolveCityFilterSelection'

interface FilterStoreState {
  /** Tabela de desconto efetivamente usada pra filtrar os registros (`DiscountRecord.city`). */
  city: string | null
  /** Cidade oficial escolhida no filtro (UI) — direciona as opções do filtro de Loja. */
  realCity: string | null
  /** Loja escolhida dentro da cidade. */
  storeCode: number | null
  categoryCode: number | null
  situation: SituationFilterValue | null
  /** Aplica os três campos do filtro de cidade de uma vez (ver `resolveCityFilterSelection.ts`). */
  setCitySelection: (selection: CityFilterSelection) => void
  setCategoryCode: (categoryCode: number | null) => void
  setSituation: (situation: SituationFilterValue | null) => void
  reset: () => void
}

const NO_CITY_SELECTION: CityFilterSelection = { city: null, realCity: null, storeCode: null }

export const useFilterStore = create<FilterStoreState>((set) => ({
  city: null,
  realCity: null,
  storeCode: null,
  categoryCode: null,
  situation: null,
  setCitySelection: (selection) => set(selection),
  setCategoryCode: (categoryCode) => set({ categoryCode }),
  setSituation: (situation) => set({ situation }),
  reset: () => set({ ...NO_CITY_SELECTION, categoryCode: null, situation: null }),
}))

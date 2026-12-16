import { createContext } from 'react'
import { Engine, initialState } from './engine'
import type { AppState } from './engine'

export const EngineContext = createContext<Engine>(new Engine())

export interface AppApi {
  s: AppState
  /** Modifie une copie de l'état puis l'applique. */
  update: (fn: (draft: AppState) => void) => void
  toast: (text: string, action?: { label: string; run: () => void }) => void
  compact: boolean
  /** Fait défiler la page jusqu'à la carte d'un joueur et la met en avant. */
  spotlight: (padId: string) => void
}

export const AppContext = createContext<AppApi>({
  s: initialState(),
  update: () => {},
  toast: () => {},
  compact: false,
  spotlight: () => {},
})

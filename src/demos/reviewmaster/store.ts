import { createContext, useContext } from 'react'
import type { Review, Sentiment, Tone } from './data'

export type PageId =
  | 'dashboard'
  | 'reviews'
  | 'analytics'
  | 'responses'
  | 'qrcode'
  | 'locations'
  | 'support'
  | 'settings'

export interface Filters {
  /** Identifiant d'établissement, ou « all ». */
  establishment: string
  sentiment: 'all' | Sentiment
}

/** État partagé par toutes les pages de la mini-version. */
export interface RmStore {
  compact: boolean
  today: Date
  reviews: Review[]
  page: PageId
  navigate: (page: PageId) => void

  tone: Tone
  setTone: (tone: Tone) => void

  query: string
  setQuery: (query: string) => void
  filters: Filters
  setFilters: (filters: Filters) => void
  showAll: boolean
  setShowAll: (showAll: boolean) => void

  /** Avis dont la réponse est en cours de « génération ». */
  generating: ReadonlySet<string>
  generate: (reviewId: string) => void
  editSuggestion: (reviewId: string, text: string) => void
  /** Ouvre la fenêtre « Publier cette réponse ? ». */
  askPublish: (reviewId: string) => void
  publish: (reviewId: string) => void

  toast: (message: string, kind?: 'ok' | 'error') => void
  /** Calque interne où s'affichent les fenêtres modales (jamais `document.body`). */
  overlayEl: HTMLElement | null
}

export const RmContext = createContext<RmStore | null>(null)

export function useRm(): RmStore {
  const store = useContext(RmContext)
  if (!store) throw new Error('RmContext manquant')
  return store
}

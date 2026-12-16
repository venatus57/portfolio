import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { DemoId, DemoProps } from './types'

/** Chaque démo est un fichier à part, téléchargé seulement quand on l'ouvre. */
export const DEMOS: Record<DemoId, LazyExoticComponent<ComponentType<DemoProps>>> = {
  vetements: lazy(() => import('./vetements')),
  patrimoine: lazy(() => import('./patrimoine')),
  reviewmaster: lazy(() => import('./reviewmaster')),
  eveil: lazy(() => import('./eveil')),
  stickbuddy: lazy(() => import('./stickbuddy')),
  dualbridge: lazy(() => import('./dualbridge')),
}

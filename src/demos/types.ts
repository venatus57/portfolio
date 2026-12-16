/**
 * Contrat commun aux six mini-démos.
 *
 * Chaque démo vit dans `src/demos/<id>/` et exporte par défaut un composant
 * React qui reçoit `DemoProps`. Elle est chargée à la demande, seule, dans un
 * cadre (téléphone, navigateur, écran ou fenêtre) dessiné par le site.
 *
 * Règles :
 *  - La démo remplit exactement son conteneur : `width` × `height` px logiques.
 *    Le site peut réduire le cadre avec un `transform: scale()`. Pour convertir
 *    une position de souris, passer par `getBoundingClientRect()` :
 *      x = (e.clientX - rect.left) * (width / rect.width)
 *  - Tout reste à l'intérieur du conteneur : pas de `position: fixed`, pas de
 *    portail vers `document.body`. Fenêtres modales et toasts en `absolute`.
 *  - Aucune requête réseau, aucun fichier distant, rien d'écrit dans le
 *    navigateur du visiteur. Données fictives, en mémoire.
 *  - CSS classique dans le dossier de la démo, toutes les classes préfixées
 *    (`vt-`, `pt-`, `rm-`, `ev-`, `sb-`, `db-`), importé depuis `index.tsx`.
 *  - Quand `active` est faux, les boucles d'animation s'arrêtent.
 */

export type DemoId =
  | 'vetements'
  | 'patrimoine'
  | 'reviewmaster'
  | 'eveil'
  | 'stickbuddy'
  | 'dualbridge'

export type FrameKind = 'phone' | 'browser' | 'desktop' | 'window'

export interface DemoProps {
  /** Largeur du conteneur, en px logiques. */
  width: number
  /** Hauteur du conteneur, en px logiques. */
  height: number
  /** Vrai quand la démo est affichée en format étroit (portrait), sur petit écran. */
  compact: boolean
  /** Faux quand la démo n'est pas visible : mettre les animations en pause. */
  active: boolean
  /** Teinte le fond de la page (DualBridge : couleur de la barre lumineuse). `null` remet la teinte par défaut. */
  setAccent?: (cssColor: string | null) => void
}

export interface Size {
  w: number
  h: number
}

export interface DemoFrameSpec {
  kind: FrameKind
  /** Taille du contenu de la démo, hors cadre. */
  size: Size
  /** Taille en format étroit. Absente pour les téléphones, qui ne changent pas. */
  compactSize?: Size
  /** Texte de la barre d'adresse (navigateur) ou de la barre de titre (fenêtre). */
  label?: string
  /** Couleur de la barre de titre d'une fenêtre. */
  tone?: 'light' | 'dark'
}

export const DEMO_IDS: DemoId[] = [
  'vetements',
  'patrimoine',
  'reviewmaster',
  'eveil',
  'stickbuddy',
  'dualbridge',
]

export const DEMO_FRAMES: Record<DemoId, DemoFrameSpec> = {
  vetements: { kind: 'phone', size: { w: 360, h: 780 } },
  patrimoine: { kind: 'phone', size: { w: 360, h: 780 } },
  eveil: { kind: 'phone', size: { w: 360, h: 780 } },
  reviewmaster: {
    kind: 'browser',
    size: { w: 1120, h: 660 },
    compactSize: { w: 390, h: 720 },
    label: 'Reproduction de la démo de reviewmaster.fr',
  },
  stickbuddy: {
    kind: 'desktop',
    size: { w: 1120, h: 680 },
    compactSize: { w: 390, h: 700 },
  },
  dualbridge: {
    kind: 'window',
    size: { w: 1040, h: 640 },
    compactSize: { w: 390, h: 720 },
    label: 'DualBridge',
    tone: 'dark',
  },
}

export function isDemoId(value: string | null | undefined): value is DemoId {
  return !!value && (DEMO_IDS as string[]).includes(value)
}

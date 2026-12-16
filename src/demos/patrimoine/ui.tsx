import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ChartLine,
  Clapperboard,
  CreditCard,
  House,
  Landmark,
  Repeat,
  ShoppingBasket,
  Bus,
  Wallet,
} from 'lucide-react'
import type { Data, CatId, Tone } from './data'
import { eur, HIDDEN, signedEur } from './format'

export type TabId = 'home' | 'spend' | 'invest' | 'future'

export interface PtCtx {
  hidden: boolean
  setHidden: (hidden: boolean) => void
  today: Date
  active: boolean
  width: number
  data: Data
  go: (tab: TabId) => void
  toast: (message: string) => void
}

export const PtContext = createContext<PtCtx | null>(null)

export function usePt(): PtCtx {
  const ctx = useContext(PtContext)
  if (!ctx) throw new Error('PtContext manquant')
  return ctx
}

/** Formate un montant, ou le masque quand l'œil est fermé. */
export function useMoney() {
  const { hidden } = usePt()
  return (value: number, cents = true, signed = false) =>
    hidden ? HIDDEN : signed ? signedEur(value, cents) : eur(value, cents)
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Compteur animé (450 ms par défaut) vers `target`. */
export function useCountUp(target: number, ms = 450): number {
  const { active } = usePt()
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))
  const from = useRef(value)

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      from.current = target
      setValue(target)
      return
    }
    const begin = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / ms)
      const eased = 1 - Math.pow(1 - k, 3)
      const v = a + (target - a) * eased
      from.current = v
      setValue(v)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms, active])

  return value
}

export const TONE_CLASS: Record<Tone, string> = {
  violet: 'pt-tone-violet',
  violetSoft: 'pt-tone-violetsoft',
  butter: 'pt-tone-butter',
  mint: 'pt-tone-mint',
  peach: 'pt-tone-peach',
  sky: 'pt-tone-sky',
}

export function Tile({
  tone,
  children,
  className = '',
  onClick,
  label,
}: {
  tone: Tone
  children: ReactNode
  className?: string
  onClick?: () => void
  label?: string
}) {
  const cls = `pt-tile ${TONE_CLASS[tone]} ${className}`
  if (onClick) {
    return (
      <button type="button" className={`${cls} pt-press`} onClick={onClick} aria-label={label}>
        {children}
      </button>
    )
  }
  return <section className={cls}>{children}</section>
}

export function Card({
  title,
  children,
  className = '',
  action,
}: {
  title?: string
  children: ReactNode
  className?: string
  action?: ReactNode
}) {
  return (
    <section className={`pt-card ${className}`}>
      {title && (
        <div className="pt-card-head">
          <h2 className="pt-card-title">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`pt-badge ${TONE_CLASS[tone]}`}>{children}</span>
}

export function AccountIcon({ kind }: { kind: 'wallet' | 'landmark' }) {
  return kind === 'wallet' ? <Wallet size={22} strokeWidth={2} /> : <Landmark size={22} strokeWidth={2} />
}

export function CatIcon({ id }: { id: CatId }) {
  const props = { size: 20, strokeWidth: 2 }
  switch (id) {
    case 'courses':
      return <ShoppingBasket {...props} />
    case 'transport':
      return <Bus {...props} />
    case 'loisirs':
      return <Clapperboard {...props} />
    case 'abos':
      return <Repeat {...props} />
    default:
      return <House {...props} />
  }
}

export const TAB_ICONS = {
  home: House,
  spend: CreditCard,
  invest: ChartLine,
}

/** Courbe lissée (Catmull-Rom → Bézier) : segments « C … » sans le « M » initial. */
export function smoothSegments(pts: [number, number][]): string {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

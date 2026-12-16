// Petits composants de l'interface de DualBridge, traduits de Svelte en React
// (Icon, PageHeader, Slider, Toggle, Segmented, ColorInput, StickTest).
import { useContext, useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { EngineContext } from './context'
import { contrastText, fromHex, toHex } from './engine'
import type { Rgb, StickConfig } from './engine'

const PATHS: Record<string, string> = {
  light: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  usb: 'M12 2v14M12 22a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 16l-5-3V9M12 13l5-3V7M6 9h2M16 5h2v2h-2z',
  bluetooth: 'M7 7l10 10-5 5V2l5 5L7 17',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  plus: 'M12 5v14M5 12h14',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  check: 'M5 12l5 5 9-11',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3',
  game: 'M5 3h14v18H5zM9 7h6M9 11h6M9 15h3',
  power: 'M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0',
  leaf: 'M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3a3 3 0 0 1-3.4 3M7 6H4a3 3 0 0 0 3.4 3',
  shuffle: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  minus: 'M5 12h14',
  history: 'M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5M12 7v5l3 3',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7L20 9M20 4v5h-5',
  mouse: 'M12 2a6 6 0 0 0-6 6v8a6 6 0 0 0 12 0V8a6 6 0 0 0-6-6zM12 6v4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
}

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? ''} />
    </svg>
  )
}

export function PageHeader({ num, title, subtitle, children }: { num: number; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <header className="db-page-header">
      <div className="db-ghost-wrap" aria-hidden="true">
        <span className="db-ghost">{title}</span>
      </div>
      <div className="db-heading">
        <span className="db-tag db-kicker">
          <b>0{num}</b> / 05
        </span>
        <h1 className="db-h1">{title}</h1>
        {subtitle && <p className="db-sub">{subtitle}</p>}
      </div>
      {children && <div className="db-header-actions">{children}</div>}
    </header>
  )
}

export function NotHere() {
  return <p className="db-nothere">Pas dans cette mini-version</p>
}

interface SliderProps {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  format?: (v: number) => string
  hint?: string
  left?: string
  right?: string
  onChange: (v: number) => void
}

export function Slider({ label, value, min = 0, max = 1, step = 0.01, format = String, hint, left, right, onChange }: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="db-slider">
      <div className="db-slider-top">
        <span className="db-name">{label}</span>
        <span className="db-value">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--pct' as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        aria-label={label}
      />
      {(left || right) && (
        <div className="db-ends">
          <span>{left}</span>
          <span>{right}</span>
        </div>
      )}
      {hint && <p className="db-hint">{hint}</p>}
    </div>
  )
}

export function Toggle({ label, checked, hint, disabled, onChange }: { label: string; checked: boolean; hint?: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`db-toggle${disabled ? ' db-disabled' : ''}`}>
      <span className="db-toggle-text">
        <span className="db-name">{label}</span>
        {hint && <span className="db-hint">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span className="db-switch" aria-hidden="true">
        <span className="db-knob" />
      </span>
    </label>
  )
}

export function Segmented<T extends string>({ options, value, onChange, label, big }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string; big?: boolean }) {
  return (
    <div className={`db-seg${big ? ' db-big' : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          className={o.value === value ? 'db-active' : ''}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
            if (!step) return
            e.preventDefault()
            const next = (i + step + options.length) % options.length
            onChange(options[next].value)
            ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
          }}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const PRESETS = ['#FF1010', '#FF7800', '#FFD200', '#00DC3C', '#00DCDC', '#0040FF', '#8C28FF', '#FF28A0', '#FFFFFF']

export function ColorInput({ value, onChange, label, presets = true }: { value: Rgb; onChange: (c: Rgb) => void; label?: string; presets?: boolean }) {
  const hex = toHex(value)
  const id = useId()
  return (
    <div className="db-color-input">
      {label && (
        <label className="db-name" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="db-color-row">
        <label className="db-swatch" style={{ ['--c' as string]: hex, ['--c-ink' as string]: contrastText(hex) }} title={hex}>
          <input id={id} type="color" value={hex.toLowerCase()} onChange={(e) => onChange(fromHex(e.currentTarget.value))} aria-label={label || hex} />
          <span className="db-hex">{hex}</span>
        </label>
        {presets && (
          <div className="db-presets">
            {PRESETS.map((p) => (
              <button key={p} type="button" className={`db-preset${p === hex ? ' db-active' : ''}`} style={{ ['--c' as string]: p }} aria-label={p} onClick={() => onChange(fromHex(p))} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Test du stick : position brute et position vue par le jeu (StickTest.svelte).
const R = 70
const toAxis = (v: number) => (v >= 128 ? (v - 128) / 127 : (v - 128) / 128)

export function StickTest({ config, padId, which }: { config: StickConfig; padId: string | null; which: 'l' | 'r' }) {
  const engine = useContext(EngineContext)
  const rawRef = useRef<SVGCircleElement>(null)
  const mapRef = useRef<SVGCircleElement>(null)
  const cfg = useRef(config)
  cfg.current = config

  useEffect(() => {
    if (!padId) return
    const rapid = { active: false, peak: 0, trough: 0 }
    const direction = (c: StickConfig, vx: number, vy: number) => {
      const half = Math.min(60, Math.max(0, c.diagonal_width)) / 2
      const limit = Math.tan(((45 - half) * Math.PI) / 180)
      const ax = Math.abs(vx)
      const ay = Math.abs(vy)
      if (half > 0 && Math.min(ax, ay) >= Math.max(ax, ay) * limit) return { x: Math.sign(vx), y: Math.sign(vy) }
      return ax >= ay ? { x: Math.sign(vx), y: 0 } : { x: 0, y: Math.sign(vy) }
    }
    const map = (c: StickConfig, rx: number, ry: number) => {
      const vx = c.invert_x ? -rx : rx
      const vy = c.invert_y ? -ry : ry
      const mag = Math.hypot(vx, vy)
      if (c.digital && c.rapid) {
        const sens = Math.min(0.5, Math.max(0.02, c.rapid_sensitivity))
        if (rapid.active) {
          if (mag < 0.12 || mag <= rapid.peak - sens) {
            rapid.active = false
            rapid.trough = mag
            return { x: 0, y: 0 }
          }
          rapid.peak = Math.max(rapid.peak, mag)
          return direction(c, vx, vy)
        }
        rapid.trough = Math.min(rapid.trough, mag)
        if (mag >= 0.12 && mag >= rapid.trough + sens) {
          rapid.active = true
          rapid.peak = mag
          return direction(c, vx, vy)
        }
        return { x: 0, y: 0 }
      }
      if (c.digital) {
        const th = Math.min(0.95, Math.max(0.05, c.digital_threshold))
        if (mag < th) return { x: 0, y: 0 }
        return direction(c, vx, vy)
      }
      const dz = Math.min(0.99, Math.max(0, c.deadzone))
      if (mag <= dz || mag === 0) return { x: 0, y: 0 }
      const outer = Math.min(1, Math.max(dz + 0.01, c.outer))
      let t = Math.min(1, (mag - dz) / (outer - dz))
      t = Math.pow(t, Math.min(10, Math.max(0.1, c.curve)))
      const ad = Math.min(0.99, Math.max(0, c.anti_deadzone))
      const out = ad + (1 - ad) * t
      const k = out / mag
      return { x: Math.max(-1, Math.min(1, vx * k)), y: Math.max(-1, Math.min(1, vy * k)) }
    }
    let lastKey = ''
    return engine.addHook(() => {
      const i = engine.input(padId)
      const x = which === 'l' ? i.lx : i.rx
      const y = which === 'l' ? i.ly : i.ry
      const key = `${x},${y}`
      if (key === lastKey && !cfg.current.rapid) return
      lastKey = key
      const raw = { x: toAxis(x), y: toAxis(y) }
      const m = map(cfg.current, raw.x, raw.y)
      rawRef.current?.setAttribute('cx', (raw.x * R).toFixed(1))
      rawRef.current?.setAttribute('cy', (raw.y * R).toFixed(1))
      mapRef.current?.setAttribute('cx', (m.x * R).toFixed(1))
      mapRef.current?.setAttribute('cy', (m.y * R).toFixed(1))
    })
  }, [engine, padId, which])

  const c = config
  const inner = R * (c.rapid ? 0.12 : c.digital_threshold)
  const half = Math.min(60, Math.max(0, c.diagonal_width)) / 2
  return (
    <svg className="db-sticktest" viewBox="-80 -80 160 160" width="170" height="170" aria-hidden="true">
      <circle r={R} className="db-st-base" />
      {c.digital ? (
        <>
          <circle r={inner} className="db-st-dead" />
          {[0, 1, 2, 3].flatMap((q) =>
            (half > 0 ? [45 - half, 45 + half] : [45]).map((deg, i) => {
              const a = ((q * 90 + deg) * Math.PI) / 180
              return <line key={`${q}-${i}`} x1={Math.cos(a) * inner} y1={Math.sin(a) * inner} x2={Math.cos(a) * R} y2={Math.sin(a) * R} className="db-st-sector" />
            }),
          )}
        </>
      ) : (
        <>
          <circle r={R * c.outer} className="db-st-outer" />
          <circle r={R * c.deadzone} className="db-st-dead" />
        </>
      )}
      <line x1={-R} y1="0" x2={R} y2="0" className="db-st-axis" />
      <line x1="0" y1={-R} x2="0" y2={R} className="db-st-axis" />
      <circle ref={rawRef} r="6" className="db-st-raw" />
      <circle ref={mapRef} r="4.5" className="db-st-mapped" />
    </svg>
  )
}

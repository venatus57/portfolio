// La manette dans les mains du joueur : la photo de la vraie, vivante
// (d'après ControllerMirror.svelte). Les boutons appuyés s'allument à la
// couleur du joueur, les sticks bougent, les gâchettes se remplissent, les
// doigts apparaissent sur le pavé tactile et la barre lumineuse prend la
// couleur de la manette. Ici, on peut aussi appuyer dessus.
import { useContext, useEffect, useId, useRef } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { ART, ART_H, ART_TOP, ART_W, GAUGE_H, GAUGE_LEAN, GAUGE_W, PHOTO_PAD } from './art'
import type { Box, Glyph, PadKind, Pt, Spot } from './art'
import type { Input, MirrorHandle, Model } from './engine'
import { EngineContext } from './context'

export function padKind(model: Model): PadKind {
  return model === 'dual_shock4' ? 'ps4' : model === 'switch_pro' ? 'pro' : 'ps5'
}

const LABELS: Record<string, string> = {
  triangle: 'Triangle',
  circle: 'Rond',
  cross: 'Croix',
  square: 'Carré',
  dpad_up: 'Haut',
  dpad_down: 'Bas',
  dpad_left: 'Gauche',
  dpad_right: 'Droite',
  share: 'Create',
  options: 'Options',
  ps: 'Bouton PS',
  mute: 'Micro',
  touchpad: 'Pavé tactile',
  l1: 'L1',
  r1: 'R1',
}
const PRO_LABELS: Record<string, string> = {
  triangle: 'X',
  circle: 'A',
  cross: 'B',
  square: 'Y',
  share: 'Moins',
  options: 'Plus',
  ps: 'Home',
  touchpad: 'Capture',
  l1: 'L',
  r1: 'R',
}

function glyph(g: Glyph, x: number, y: number, k: number): ReactNode {
  switch (g) {
    case 'triangle':
      return <path className="db-glyph" d={`M${x} ${y - k}L${x + k * 0.98} ${y + k * 0.7}L${x - k * 0.98} ${y + k * 0.7}Z`} />
    case 'circle':
      return <circle className="db-glyph" cx={x} cy={y} r={k * 0.9} />
    case 'cross':
      return <path className="db-glyph" d={`M${x - k * 0.76} ${y - k * 0.76}L${x + k * 0.76} ${y + k * 0.76}M${x + k * 0.76} ${y - k * 0.76}L${x - k * 0.76} ${y + k * 0.76}`} />
    case 'square':
      return <rect className="db-glyph" x={x - k * 0.8} y={y - k * 0.8} width={k * 1.6} height={k * 1.6} />
    case 'up':
      return <path className="db-glyph db-solid" d={`M${x} ${y - k * 0.6}L${x + k} ${y + k * 0.6}L${x - k} ${y + k * 0.6}Z`} />
    case 'down':
      return <path className="db-glyph db-solid" d={`M${x} ${y + k * 0.6}L${x + k} ${y - k * 0.6}L${x - k} ${y - k * 0.6}Z`} />
    case 'left':
      return <path className="db-glyph db-solid" d={`M${x - k * 0.6} ${y}L${x + k * 0.6} ${y - k}L${x + k * 0.6} ${y + k}Z`} />
    case 'right':
      return <path className="db-glyph db-solid" d={`M${x + k * 0.6} ${y}L${x - k * 0.6} ${y - k}L${x - k * 0.6} ${y + k}Z`} />
    case 'minus':
      return <path className="db-glyph" d={`M${x - k} ${y}L${x + k} ${y}`} />
    case 'plus':
      return <path className="db-glyph" d={`M${x - k} ${y}L${x + k} ${y}M${x} ${y - k}L${x} ${y + k}`} />
    case 'home':
      return (
        <path
          className="db-glyph"
          d={`M${x - k} ${y}L${x} ${y - k}L${x + k} ${y}M${x - k * 0.62} ${y - k * 0.1}L${x - k * 0.62} ${y + k * 0.85}L${x + k * 0.62} ${y + k * 0.85}L${x + k * 0.62} ${y - k * 0.1}`}
        />
      )
    case 'capture':
      return <circle className="db-glyph db-solid" cx={x} cy={y} r={k * 0.62} />
    default:
      return (
        <text className="db-letter" x={x} y={y} fontSize={k * 2.1}>
          {g}
        </text>
      )
  }
}

const center = (s: Spot): Pt => s.at ?? (s.e ? [s.e[0], s.e[1]] : s.bar ? [s.bar[0], s.bar[1]] : [0, 0])
/** Jusqu'où tirer un stick (unités de la photo) pour l'incliner à fond. */
const REACH = 150

interface Props {
  model: Model
  padId: string | null
  width: number
  hud?: boolean
  /** Couleur des boutons appuyés ; sinon celle du joueur, héritée. */
  color?: string
  ink?: string
  /** L'aperçu de la page Lumière : couleur donnée par son propre calcul. */
  ownGlow?: boolean
  interactive?: boolean
  onHandle?: (h: MirrorHandle | null) => void
}

export function Mirror({ model, padId, width, hud = true, color, ink, ownGlow = false, interactive = true, onHandle }: Props) {
  const engine = useContext(EngineContext)
  const uid = useId().replace(/:/g, '')
  const kind = padKind(model)
  const art = ART[kind]
  const ps = kind !== 'pro'
  const top = hud ? ART_TOP : 0
  const height = ART_H - ART_TOP + top
  const oy = top + (ART_H - ART_TOP - art.h) / 2
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`
  const place = (b: Box): CSSProperties => ({
    left: pct(b[0], ART_W),
    top: pct(b[1] + oy, height),
    width: pct(b[2], ART_W),
    height: pct(b[3], height),
  })

  const rootRef = useRef<HTMLDivElement>(null)
  const capL = useRef<HTMLDivElement>(null)
  const capR = useRef<HTMLDivElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const coreRef = useRef<HTMLImageElement>(null)
  const backRef = useRef<HTMLDivElement>(null)
  const l2Ref = useRef<SVGRectElement>(null)
  const r2Ref = useRef<SVGRectElement>(null)
  const fingerRef = useRef<SVGCircleElement>(null)
  const padRef = useRef<SVGPathElement>(null)
  const spotRefs = useRef(new Map<string, SVGGElement>())
  const ledRefs = useRef<(SVGGElement | null)[]>([])
  const glowRef = useRef('')

  useEffect(() => {
    const push = (v: number) => ((v - 128) / 128) * art.travel
    // On n'écrit dans le DOM que ce qui a changé : chaque écriture coûte
    // un repeint, même quand la valeur est la même.
    const last = new Map<string, string>()
    const changed = (k: string, v: string) => {
      if (last.get(k) === v) return false
      last.set(k, v)
      return true
    }
    const attr = (el: Element | null, k: string, name: string, v: string) => {
      if (el && changed(k, v)) el.setAttribute(name, v)
    }
    const tr = (el: HTMLDivElement | null, k: string, x: number, y: number, box: Box) => {
      const v = `translate(${pct(push(x), box[2])},${pct(push(y), box[3])})`
      if (el && changed(k, v)) el.style.transform = v
    }
    const quad = art.touchpad?.quad
    const handle: MirrorHandle = {
      padId,
      ownGlow,
      setInput(i: Input) {
        tr(capL.current, 'cl', i.lx, i.ly, art.sticks[0].box)
        tr(capR.current, 'cr', i.rx, i.ry, art.sticks[1].box)
        capL.current?.classList.toggle('db-on', i.buttons.has('l3'))
        capR.current?.classList.toggle('db-on', i.buttons.has('r3'))
        for (const [b, el] of spotRefs.current) {
          const on = i.buttons.has(b)
          if (el.classList.contains('db-on') !== on) el.classList.toggle('db-on', on)
        }
        padRef.current?.classList.toggle('db-on', i.buttons.has('touchpad'))
        const fill = (v: number) => String(((v / 255) * (GAUGE_W + GAUGE_LEAN)).toFixed(1))
        attr(l2Ref.current, 'l2', 'width', fill(i.l2))
        if (r2Ref.current) {
          const w = (i.r2 / 255) * (GAUGE_W + GAUGE_LEAN)
          attr(r2Ref.current, 'r2w', 'width', w.toFixed(1))
          attr(r2Ref.current, 'r2x', 'x', (art.r2[0] + GAUGE_W - w).toFixed(1))
        }
        const f = fingerRef.current
        if (f && quad) {
          if (i.touch) {
            const [tl, tr2, br, bl] = quad
            const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
            const [u, v] = i.touch
            const p = mix(mix(tl, tr2, u), mix(bl, br, u), v)
            attr(f, 'fx', 'cx', p[0].toFixed(1))
            attr(f, 'fy', 'cy', p[1].toFixed(1))
            if (changed('fd', '')) f.style.display = ''
          } else if (changed('fd', 'none')) f.style.display = 'none'
        }
      },
      setGlow(hex: string, lit: number) {
        if (hex === glowRef.current) return
        glowRef.current = hex
        lightRef.current?.style.setProperty('--glow', hex)
        backRef.current?.style.setProperty('--glow', hex)
        if (coreRef.current) coreRef.current.style.opacity = (lit * 0.5).toFixed(2)
      },
      setLeds(mask: number) {
        const n = art.leds.at.length
        const on = (i: number) => (mask & (1 << i)) !== 0
        const count = Math.min(n, [0, 1, 2, 3, 4].filter(on).length)
        ledRefs.current.forEach((el, i) => {
          const v = (ps ? on(i) : i < count) ? '' : 'none'
          if (el && changed('led' + i, v)) el.style.display = v
        })
      },
    }
    onHandle?.(handle)
    const off = engine.register(handle)
    return () => {
      off()
      onHandle?.(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, padId, kind, ownGlow, hud])

  // Interactions -------------------------------------------------------
  const live = interactive && !!padId
  const toArt = (e: { clientX: number; clientY: number }): Pt => {
    const r = rootRef.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * ART_W, ((e.clientY - r.top) / r.height) * height - oy]
  }

  const pressHandlers = (b: string) =>
    live
      ? {
          onPointerDown: (e: ReactPointerEvent<SVGElement>) => {
            e.preventDefault()
            ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
            engine.press(padId!, b, true)
          },
          onPointerUp: () => engine.press(padId!, b, false),
          onPointerCancel: () => engine.press(padId!, b, false),
          onKeyDown: (e: ReactKeyboardEvent) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault()
              engine.press(padId!, b, true)
            }
          },
          onKeyUp: (e: ReactKeyboardEvent) => {
            if (e.key === ' ' || e.key === 'Enter') engine.press(padId!, b, false)
          },
          onBlur: () => engine.press(padId!, b, false),
          tabIndex: 0,
          role: 'button',
          'aria-label': (kind === 'pro' ? PRO_LABELS[b] : undefined) ?? LABELS[b] ?? b,
        }
      : {}

  const stickHandlers = (which: 'l' | 'r') => {
    if (!live) return {}
    const box = art.sticks[which === 'l' ? 0 : 1].box
    const cx = box[0] + box[2] / 2
    const cy = box[1] + box[3] / 2
    let moved = false
    const set = (e: { clientX: number; clientY: number }) => {
      const [x, y] = toArt(e)
      let dx = (x - cx) / REACH
      let dy = (y - cy) / REACH
      const m = Math.hypot(dx, dy)
      if (m > 1) {
        dx /= m
        dy /= m
      }
      if (m > 0.12) moved = true
      engine.stick(padId!, which, Math.round(128 + dx * 127), Math.round(128 + dy * 127))
    }
    return {
      onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        e.currentTarget.classList.add('db-held')
        moved = false
        set(e)
      },
      onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) set(e)
      },
      onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove('db-held')
        engine.stick(padId!, which, 128, 128)
        // Un clic sans bouger enfonce le stick (L3 / R3).
        if (!moved) {
          engine.press(padId!, which === 'l' ? 'l3' : 'r3', true)
          window.setTimeout(() => engine.press(padId!, which === 'l' ? 'l3' : 'r3', false), 160)
        }
      },
      onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove('db-held')
        engine.stick(padId!, which, 128, 128)
      },
      onKeyDown: (e: ReactKeyboardEvent) => {
        const dirs: Record<string, [number, number]> = { ArrowLeft: [1, 128], ArrowRight: [255, 128], ArrowUp: [128, 1], ArrowDown: [128, 255] }
        const d = dirs[e.key]
        if (d) {
          e.preventDefault()
          engine.stick(padId!, which, d[0], d[1])
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          engine.press(padId!, which === 'l' ? 'l3' : 'r3', true)
        }
      },
      onKeyUp: (e: ReactKeyboardEvent) => {
        if (e.key.startsWith('Arrow')) engine.stick(padId!, which, 128, 128)
        else if (e.key === ' ' || e.key === 'Enter') engine.press(padId!, which === 'l' ? 'l3' : 'r3', false)
      },
      tabIndex: 0,
      role: 'button',
      'aria-label': `${which === 'l' ? 'Stick gauche' : 'Stick droit'} : glisser pour l'incliner`,
    }
  }

  const touchHandlers = () => {
    const pad = art.touchpad
    if (!live || !pad) return {}
    const [tl, tr, , bl] = pad.quad
    const set = (e: { clientX: number; clientY: number }) => {
      const [x, y] = toArt(e)
      const v = Math.min(1, Math.max(0, (y - tl[1]) / (bl[1] - tl[1])))
      const left = tl[0] + (bl[0] - tl[0]) * v
      const right = tr[0] + (pad.quad[2][0] - tr[0]) * v
      const u = Math.min(1, Math.max(0, (x - left) / (right - left)))
      engine.touch(padId!, [u, v])
    }
    return {
      onPointerDown: (e: ReactPointerEvent<SVGPathElement>) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        set(e)
      },
      onPointerMove: (e: ReactPointerEvent<SVGPathElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) set(e)
      },
      onPointerUp: () => engine.touch(padId!, null),
      onPointerCancel: () => engine.touch(padId!, null),
      onKeyDown: (e: ReactKeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          engine.touch(padId!, [0.5, 0.5])
          engine.press(padId!, 'touchpad', true)
        }
      },
      onKeyUp: (e: ReactKeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          engine.touch(padId!, null)
          engine.press(padId!, 'touchpad', false)
        }
      },
      tabIndex: 0,
      role: 'button',
      'aria-label': 'Pavé tactile : poser un doigt',
    }
  }

  const triggerHandlers = (which: 'l2' | 'r2') =>
    live
      ? {
          onPointerDown: (e: ReactPointerEvent<SVGElement>) => {
            e.preventDefault()
            ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
            engine.trigger(padId!, which, 255)
          },
          onPointerUp: () => engine.trigger(padId!, which, 0),
          onPointerCancel: () => engine.trigger(padId!, which, 0),
          onKeyDown: (e: ReactKeyboardEvent) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              engine.trigger(padId!, which, 255)
            }
          },
          onKeyUp: (e: ReactKeyboardEvent) => {
            if (e.key === ' ' || e.key === 'Enter') engine.trigger(padId!, which, 0)
          },
          tabIndex: 0,
          role: 'button',
          'aria-label': which === 'l2' ? (ps ? 'L2' : 'ZL') : ps ? 'R2' : 'ZR',
        }
      : {}

  const frame = ([x, y]: Pt) => `M${x} ${y}L${x + GAUGE_W} ${y}L${x + GAUGE_W - GAUGE_LEAN} ${y + GAUGE_H}L${x - GAUGE_LEAN} ${y + GAUGE_H}Z`
  const style: CSSProperties = { width, aspectRatio: `${ART_W} / ${height}` }
  if (color) Object.assign(style, { '--pc': color, '--pc-ink': ink ?? '#fff' })

  return (
    <div className={`db-mirror${live ? ' db-live' : ''}`} ref={rootRef} style={style}>
      {art.backLight && <div className="db-back-light" ref={backRef} style={place(art.backLight)} />}
      <img
        className="db-photo"
        src={art.photo}
        alt={`Manette ${model === 'dual_sense' ? 'DualSense' : model === 'dual_shock4' ? 'DualShock 4' : 'Pro Controller'}`}
        draggable={false}
        style={place([-PHOTO_PAD.x, -PHOTO_PAD.top, ART_W + 2 * PHOTO_PAD.x, art.h + PHOTO_PAD.top + PHOTO_PAD.bottom])}
      />
      {art.light && (
        <>
          <div
            className="db-light"
            ref={lightRef}
            style={{ ...place(art.light.box), WebkitMaskImage: `url(${art.light.map})`, maskImage: `url(${art.light.map})` }}
          />
          <img className="db-core" ref={coreRef} src={art.light.core} alt="" draggable={false} style={{ ...place(art.light.box), opacity: 0 }} />
        </>
      )}
      <div className="db-cap" ref={capL} style={place(art.sticks[0].box)} {...stickHandlers('l')}>
        <img src={art.sticks[0].src} alt="" draggable={false} />
      </div>
      <div className="db-cap" ref={capR} style={place(art.sticks[1].box)} {...stickHandlers('r')}>
        <img src={art.sticks[1].src} alt="" draggable={false} />
      </div>

      <svg className="db-live-svg" viewBox={`0 0 ${ART_W} ${height}`}>
        {hud && (
          <defs>
            <clipPath id={`${uid}-l2`}>
              <path d={frame(art.l2)} />
            </clipPath>
            <clipPath id={`${uid}-r2`}>
              <path d={frame(art.r2)} />
            </clipPath>
          </defs>
        )}
        <g transform={`translate(0 ${oy})`}>
          {hud && (
            <>
              <g className="db-gauge" {...triggerHandlers('l2')}>
                <path className="db-frame" d={frame(art.l2)} />
                <rect ref={l2Ref} className="db-fill" clipPath={`url(#${uid}-l2)`} x={art.l2[0] - GAUGE_LEAN} y={art.l2[1]} width={0} height={GAUGE_H} />
                <text className="db-tl" x={art.l2[0] - GAUGE_LEAN - 18} y={art.l2[1] + GAUGE_H - 13} textAnchor="end">
                  {ps ? 'L2' : 'ZL'}
                </text>
              </g>
              <g className="db-gauge" {...triggerHandlers('r2')}>
                <path className="db-frame" d={frame(art.r2)} />
                <rect ref={r2Ref} className="db-fill" clipPath={`url(#${uid}-r2)`} x={art.r2[0] + GAUGE_W} y={art.r2[1]} width={0} height={GAUGE_H} />
                <text className="db-tl" x={art.r2[0] + GAUGE_W + 18} y={art.r2[1] + GAUGE_H - 13}>
                  {ps ? 'R2' : 'ZR'}
                </text>
              </g>
              {(['l1', 'r1'] as const).map((b) => (
                <g
                  key={b}
                  className="db-spot db-shoulder-g"
                  ref={(el) => {
                    if (el) spotRefs.current.set(b, el)
                    else spotRefs.current.delete(b)
                  }}
                  {...pressHandlers(b)}
                >
                  <path className="db-shoulder-hit" d={art[b]} />
                  <path className="db-shoulder" d={art[b]} />
                </g>
              ))}
            </>
          )}

          {art.touchpad && (
            <>
              <path className="db-pad" ref={padRef} d={art.touchpad.d} {...touchHandlers()} />
              <circle className="db-finger" ref={fingerRef} r={24} cx={0} cy={0} style={{ display: 'none' }} />
            </>
          )}

          {art.leds.at.map((at, i) => (
            <g
              key={i}
              ref={(el) => {
                ledRefs.current[i] = el
              }}
              style={{ display: 'none' }}
            >
              <ellipse className="db-led-halo" cx={at[0]} cy={at[1]} rx={art.leds.size[0] * 2} ry={art.leds.size[1] * 2.6} fill={art.leds.color} />
              <ellipse cx={at[0]} cy={at[1]} rx={art.leds.size[0]} ry={art.leds.size[1]} fill={art.leds.color} />
            </g>
          ))}

          {art.spots.map((s) => {
            const at = center(s)
            return (
              <g
                key={s.b}
                className="db-spot"
                ref={(el) => {
                  if (el) spotRefs.current.set(s.b, el)
                  else spotRefs.current.delete(s.b)
                }}
                {...pressHandlers(s.b)}
              >
                {s.e ? (
                  <ellipse className="db-hit" cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} />
                ) : s.bar ? (
                  <rect
                    className="db-hit"
                    x={s.bar[0] - s.bar[2] / 2}
                    y={s.bar[1] - s.bar[3] / 2}
                    width={s.bar[2]}
                    height={s.bar[3]}
                    rx={Math.min(s.bar[2], s.bar[3]) / 2}
                    transform={`rotate(${s.bar[4]} ${s.bar[0]} ${s.bar[1]})`}
                  />
                ) : (
                  <path className="db-hit" d={s.d} />
                )}
                {s.glyph && glyph(s.glyph, at[0], at[1], s.size ?? 26)}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

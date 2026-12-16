import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as RPointerEvent } from 'react'
import { Image as ImageIcon, Music, Pause, Play, RotateCcw, SkipBack, SkipForward, StickyNote, X } from 'lucide-react'
import type { DemoProps } from '../types'
import { StickEngine, type Win } from './engine'
import './stickbuddy.css'

const TASKBAR = 44
const TITLE = 30

function layout(compact: boolean): Win[] {
  if (compact) {
    return [
      { id: 'notes', title: 'Notes', x: 16, y: 400, w: 220, h: 228, open: true, z: 1 },
      { id: 'photos', title: 'Photos', x: 232, y: 268, w: 146, h: 150, open: true, z: 2 },
    ]
  }
  return [
    { id: 'notes', title: 'Notes', x: 60, y: 330, w: 370, h: 262, open: true, z: 1 },
    { id: 'photos', title: 'Photos', x: 420, y: 165, w: 300, h: 220, open: true, z: 2 },
    { id: 'musique', title: 'Musique', x: 790, y: 468, w: 270, h: 150, open: true, z: 3 },
  ]
}

const ICONS = { notes: StickyNote, photos: ImageIcon, musique: Music } as const

const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

type SbApi = Record<string, unknown>

export default function Demo({ width, height, compact, active }: DemoProps) {
  const H = compact ? 56 : 70
  const groundY = height - TASKBAR
  const [wins, setWins] = useState<Win[]>(() => layout(compact))
  const [now, setNow] = useState(() => new Date())
  const [playing, setPlaying] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<StickEngine | null>(null)
  const grabRef = useRef<number | null>(null)
  const winDrag = useRef<{ id: string; dx: number; dy: number; pid: number } | null>(null)
  const winsRef = useRef(wins)
  const [dpr] = useState(() => (typeof window === 'undefined' ? 1 : Math.min(3, window.devicePixelRatio || 1)))

  // moteur : créé au montage, détruit au démontage (StrictMode monte deux fois)
  useEffect(() => {
    const eng = new StickEngine(H, { width, height, groundY, wins: winsRef.current }, Math.round(width * (compact ? 0.78 : 0.5)))
    eng.reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    engineRef.current = eng
    return () => {
      engineRef.current = null
    }
  }, [H, width, height, groundY, compact])

  useLayoutEffect(() => {
    winsRef.current = wins
    const eng = engineRef.current
    if (eng) eng.world = { width, height, groundY, wins }
  }, [wins, width, height, groundY])

  // boucle d'animation
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    let raf = 0
    let last = performance.now()
    let drawn = -1
    let drawnEng: StickEngine | null = null
    const frame = (t: number) => {
      const eng = engineRef.current
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000))
      last = t
      if (eng) {
        eng.world = { width, height, groundY, wins: winsRef.current }
        if (active) eng.update(dt)
        if (eng.version !== drawn || eng !== drawnEng) {
          drawn = eng.version
          drawnEng = eng
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, width, height)
          eng.draw(ctx)
        }
      }
      if (active) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [active, width, height, groundY, dpr])

  // horloge réelle
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(new Date()), 10_000)
    return () => window.clearInterval(id)
  }, [active])

  // pilotage réservé aux tests (banc d'essai seulement)
  useEffect(() => {
    if (!location.pathname.endsWith('dev.html')) return
    const w = window as unknown as { __sb?: SbApi }
    const eng = () => engineRef.current!
    w.__sb = {
      pause: () => { eng().paused = true },
      resume: () => { eng().paused = false },
      step: (s: number) => eng().step(s),
      seed: (n: number) => eng().seed(n),
      calm: (v = true) => { eng().reduced = v },
      walkTo: (x: number, run = false) => eng().walkTo(x, run),
      goTo: (id: string, x: number) => eng().goTo(id, x),
      turn: () => eng().turnAround(),
      throw: (x: number, y: number, vx: number, vy: number, landing?: 'light' | 'roll' | 'hero' | 'heavy') => eng().throwFrom(x, y, vx, vy, landing),
      hold: (x: number, y: number) => eng().grab(x, y, performance.now() / 1000),
      drag: (x: number, y: number) => eng().drag(x, y, performance.now() / 1000),
      release: (vx: number, vy: number) => eng().release(performance.now() / 1000, { vx, vy }),
      state: () => eng().info(),
      skel: () => eng().skel,
      moveWindow: (id: string, x: number, y: number) => setWins((ws) => ws.map((v) => (v.id === id ? { ...v, x, y } : v))),
      closeWindow: (id: string) => setWins((ws) => ws.map((v) => (v.id === id ? { ...v, open: false } : v))),
      reset: () => setWins(layout(compact)),
    }
    return () => {
      delete w.__sb
    }
  }, [compact])

  const toLocal = (e: { clientX: number; clientY: number }) => {
    const el = rootRef.current!
    const r = el.getBoundingClientRect()
    return { x: (e.clientX - r.left) * (width / r.width), y: (e.clientY - r.top) * (height / r.height) }
  }

  // saisie du bonhomme : priorité sur les fenêtres
  const onDownCapture = (e: RPointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current
    if (!eng || e.button > 0) return
    const p = toLocal(e)
    const tol = e.pointerType === 'mouse' ? 8 : 16
    if (!eng.hitTest(p.x, p.y, tol)) return
    e.stopPropagation()
    e.preventDefault()
    rootRef.current!.setPointerCapture(e.pointerId)
    rootRef.current!.style.cursor = 'grabbing'
    grabRef.current = e.pointerId
    eng.grab(p.x, p.y, e.timeStamp / 1000)
  }
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current
    if (!eng) return
    const p = toLocal(e)
    if (grabRef.current === e.pointerId) {
      eng.drag(p.x, p.y, e.timeStamp / 1000)
      return
    }
    const d = winDrag.current
    if (d && d.pid === e.pointerId) {
      setWins((ws) =>
        ws.map((v) =>
          v.id === d.id ? { ...v, x: clampN(p.x - d.dx, -v.w + 90, width - 90), y: clampN(p.y - d.dy, 0, groundY - TITLE - 4) } : v,
        ),
      )
      return
    }
    if (e.pointerType === 'mouse') rootRef.current!.style.cursor = eng.hitTest(p.x, p.y, 8) ? 'grab' : ''
  }
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (grabRef.current === e.pointerId) {
      grabRef.current = null
      rootRef.current!.style.cursor = ''
      engineRef.current?.release(e.timeStamp / 1000)
    }
    if (winDrag.current?.pid === e.pointerId) winDrag.current = null
  }

  const front = (id: string) =>
    setWins((ws) => {
      const top = Math.max(...ws.map((v) => v.z))
      return ws.map((v) => (v.id === id ? { ...v, z: top + 1, open: true } : v))
    })

  const startWinDrag = (e: RPointerEvent<HTMLDivElement>, win: Win) => {
    if (e.button > 0) return
    const p = toLocal(e)
    winDrag.current = { id: win.id, dx: p.x - win.x, dy: p.y - win.y, pid: e.pointerId }
    rootRef.current!.setPointerCapture(e.pointerId)
    front(win.id)
  }

  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const date = now.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })

  return (
    <div
      ref={rootRef}
      className={`sb-root${compact ? ' sb-compact' : ''}`}
      style={{ width, height }}
      onPointerDownCapture={onDownCapture}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="sb-wall" aria-hidden="true" />
      <button type="button" className="sb-icon" onClick={() => setWins(layout(compact))}>
        <span className="sb-icon-tile">
          <RotateCcw size={20} strokeWidth={2.2} />
        </span>
        <span className="sb-icon-label">Rouvrir les fenêtres</span>
      </button>

      {wins.map((win) =>
        win.open ? (
          <section
            key={win.id}
            className={`sb-win sb-win-${win.id}`}
            style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: 10 + win.z }}
            aria-label={win.title}
            onPointerDown={() => front(win.id)}
          >
            <div className="sb-title" onPointerDown={(e) => startWinDrag(e, win)}>
              <span className="sb-title-text">{win.title}</span>
              <button
                type="button"
                className="sb-close"
                aria-label={`Fermer ${win.title}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setWins((ws) => ws.map((v) => (v.id === win.id ? { ...v, open: false } : v)))}
              >
                <X size={15} strokeWidth={2.2} />
              </button>
            </div>
            <div className="sb-body">
              {win.id === 'notes' && <NotesBody compact={compact} />}
              {win.id === 'photos' && <PhotosBody compact={compact} />}
              {win.id === 'musique' && <MusicBody playing={playing} onToggle={() => setPlaying((v) => !v)} />}
            </div>
          </section>
        ) : null,
      )}

      <div className="sb-taskbar">
        <div className="sb-apps">
          {wins.map((win) => {
            const Icon = ICONS[win.id as keyof typeof ICONS]
            return (
              <button
                key={win.id}
                type="button"
                className={`sb-app${win.open ? ' sb-app-open' : ''}`}
                aria-label={win.open ? `${win.title} (ouverte)` : `Ouvrir ${win.title}`}
                title={win.title}
                onClick={() => front(win.id)}
              >
                <Icon size={19} strokeWidth={2} />
              </button>
            )
          })}
        </div>
        <div className="sb-clock" aria-label={`Il est ${time}`}>
          <span>{time}</span>
          {!compact && <span className="sb-date">{date}</span>}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="sb-canvas"
        width={Math.round(width * dpr)}
        height={Math.round(height * dpr)}
        style={{ width, height }}
        aria-label="Le bonhomme : attrapez-le et lancez-le"
        role="img"
      />
    </div>
  )
}

function NotesBody({ compact }: { compact: boolean }) {
  return (
    <div className="sb-notes">
      <p className="sb-notes-h">Week-end d'Alex</p>
      <ul>
        <li>Arroser les plantes du balcon</li>
        <li>Rendre les livres à la médiathèque</li>
        <li>Acheter du pain et des clémentines</li>
        {!compact && <li>Finir le puzzle de 1000 pièces</li>}
        {!compact && <li>Appeler pour le vélo</li>}
      </ul>
    </div>
  )
}

function PhotosBody({ compact }: { compact: boolean }) {
  const n = compact ? 4 : 6
  return (
    <div className="sb-photos">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={`sb-ph sb-ph-${i}`} />
      ))}
    </div>
  )
}

function MusicBody({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <div className="sb-music">
      <div className="sb-cover" aria-hidden="true" />
      <div className="sb-track">
        <p className="sb-track-t">Lumière d'automne</p>
        <p className="sb-track-a">Trio Imaginaire</p>
        <div className="sb-bar">
          <span className={playing ? 'sb-bar-run' : ''} />
        </div>
        <div className="sb-ctrls">
          <button type="button" aria-label="Morceau précédent">
            <SkipBack size={15} />
          </button>
          <button type="button" className="sb-play" aria-label={playing ? 'Pause' : 'Lecture'} onClick={onToggle}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button type="button" aria-label="Morceau suivant">
            <SkipForward size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

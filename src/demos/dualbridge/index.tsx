// Mini-version de DualBridge 0.6.0 (Rust + Tauri + Svelte 5), réécrite en
// React d'après le code de l'app : habillage, pages et manettes simulées du
// mode démo. Les photos des manettes viennent de l'app (assets/CREDITS.md).
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/archivo/wdth-italic.css'
import '@fontsource-variable/martian-mono/wdth.css'
import './styles.css'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { DemoProps } from '../types'
import { AppContext, EngineContext } from './context'
import type { AppApi } from './context'
import { contrastText, Engine, initialState } from './engine'
import type { AppState, Page } from './engine'
import { ControllersPage, LightingPage, PartyPage, ProfilesPage, SettingsPage } from './pages'

const NAV: { page: Page; label: string }[] = [
  { page: 'controllers', label: 'Manettes' },
  { page: 'party', label: 'Soirée' },
  { page: 'lighting', label: 'Lumière' },
  { page: 'profiles', label: 'Profils' },
  { page: 'settings', label: 'Réglages' },
]
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8]
/** Largeur à laquelle l'interface est construite, puis réduite au cadre. */
const REF_W = 1400
const REF_W_COMPACT = 390

export default function Demo({ width, height, compact, active, setAccent }: DemoProps) {
  const engine = useMemo(() => new Engine(), [])
  const [s, setS] = useState<AppState>(initialState)
  const [toastMsg, setToastMsg] = useState<{ id: number; text: string; action?: { label: string; run: () => void } } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const tabsRef = useRef<HTMLElement>(null)
  const [ind, setInd] = useState({ x: 0, w: 0, ready: false })

  engine.state = s

  const update = useCallback((fn: (d: AppState) => void) => {
    setS((cur) => {
      const d = structuredClone(cur)
      fn(d)
      return d
    })
  }, [])

  const toast = useCallback((text: string, action?: { label: string; run: () => void }) => {
    setToastMsg({ id: Date.now(), text, action })
  }, [])

  useEffect(() => {
    if (!toastMsg) return
    const t = window.setTimeout(() => setToastMsg(null), toastMsg.action ? 6000 : 3200)
    return () => window.clearTimeout(t)
  }, [toastMsg])

  const spotlight = useCallback(
    (id: string) => {
      update((d) => void (d.page = 'controllers'))
      window.setTimeout(() => {
        const card = rootRef.current?.querySelector<HTMLElement>(`#db-card-${id}`)
        const main = mainRef.current
        if (!card || !main) return
        main.scrollTo({ top: Math.max(0, card.offsetTop - 20), behavior: 'smooth' })
        card.classList.remove('db-spot')
        void card.offsetWidth
        card.classList.add('db-spot')
      }, 30)
    },
    [update],
  )

  // Le moteur : boucle d'animation, couleur d'ambiance, micro coupé.
  useEffect(() => {
    engine.root = rootRef.current
    engine.onAccent = (c) => setAccent?.(c)
    engine.onMute = (id) =>
      update((d) => {
        const pad = d.pads.find((p) => p.id === id)
        if (pad) pad.micMuted = !pad.micMuted
      })
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMq = () => (engine.reduced = mq.matches)
    onMq()
    mq.addEventListener('change', onMq)
    return () => {
      mq.removeEventListener('change', onMq)
      engine.stop()
      engine.onAccent = undefined
      setAccent?.(null)
    }
  }, [engine, setAccent, update])

  useEffect(() => {
    if (active) engine.start()
    else engine.stop()
  }, [active, engine])

  // Plaque volt qui glisse sous l'onglet actif.
  const placeIndicator = useCallback(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-page="${s.page}"]`)
    if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth, ready: true })
  }, [s.page])
  useLayoutEffect(() => {
    placeIndicator()
    if (compact) tabsRef.current?.querySelector<HTMLElement>(`[data-page="${s.page}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [placeIndicator, compact, s.page])
  useEffect(() => {
    void document.fonts?.ready.then(placeIndicator)
  }, [placeIndicator])
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [s.page])

  const api: AppApi = { s, update, toast, compact, spotlight }
  const refW = compact ? REF_W_COMPACT : REF_W
  const k = width / refW
  const innerH = height / k
  const ambient = s.pads[0] ? engine.pc(s.pads[0]) : '#d9ff3d'

  return (
    <EngineContext.Provider value={engine}>
      <AppContext.Provider value={api}>
        <div className="db-root" ref={rootRef} style={{ width, height }}>
          <div
            className={`db-shell${compact ? ' db-compact' : ''}`}
            style={{ width: refW, height: innerH, transform: k === 1 ? undefined : `scale(${k})` }}
          >
            <div className="db-backdrop" aria-hidden="true">
              <div className="db-glow" data-pc={s.pads[0]?.id} style={{ ['--pc' as string]: ambient }} />
              <div className="db-halftone" />
              <div className="db-speed" />
            </div>

            <header className="db-topbar">
              <div className="db-brand">
                <svg className="db-mark" viewBox="0 0 36 24" aria-hidden="true">
                  <path className="db-mark-a" d="M10 1h10L10 23H0z" />
                  <path className="db-mark-b" d="M26 1h10L26 23H16z" />
                </svg>
                <span className="db-wordmark">
                  Dual<b>Bridge</b>
                </span>
                <span className="db-ver">v0.6.0</span>
              </div>
              {!compact && <Tabs s={s} update={update} tabsRef={tabsRef} ind={ind} />}
              <div className="db-status">
                {!compact && <span className="db-demo-note">Mini-version de démonstration : les manettes sont simulées, rien n'est piloté.</span>}
                <span className="db-chipst db-warn" title="Mode démo : manettes simulées">
                  <i />
                  Démo
                </span>
              </div>
            </header>
            {compact && (
              <>
                <div className="db-navrow">
                  <Tabs s={s} update={update} tabsRef={tabsRef} ind={ind} />
                </div>
                <p className="db-demo-note db-demo-note-c">Mini-version de démonstration : les manettes sont simulées, rien n'est piloté.</p>
              </>
            )}

            <main className="db-main" ref={mainRef}>
              {s.page === 'controllers' ? (
                <ControllersPage />
              ) : s.page === 'party' ? (
                <PartyPage />
              ) : s.page === 'lighting' ? (
                <LightingPage />
              ) : s.page === 'profiles' ? (
                <ProfilesPage />
              ) : (
                <SettingsPage />
              )}
            </main>

            <footer className="db-lobby">
              <div className="db-lobby-title" title="Appuyez sur un bouton d'une manette : son joueur s'allume ici.">
                <span className="db-tag">Joueurs</span>
                <b className="db-lobby-count">
                  {s.pads.length}
                  <span>/8</span>
                </b>
              </div>
              <div className="db-plates">
                {SLOTS.map((slot) => {
                  const c = s.pads[slot - 1]
                  const pc = c ? engine.pc(c) : ''
                  return (
                    <div className="db-slot" key={slot}>
                      {c ? (
                        <button
                          key={c.id}
                          className={`db-plate db-plate-on${c.battery <= 15 && c.charging === 'discharging' ? ' db-low' : ''}`}
                          data-pc={c.id}
                          data-hit={c.id}
                          style={{ ['--pc' as string]: pc, ['--pc-ink' as string]: contrastText(pc) }}
                          title={`P${slot} · ${c.name} · ${c.battery} %`}
                          onClick={() => spotlight(c.id)}
                        >
                          <span className="db-p">P{slot}</span>
                          <span className="db-who">{c.name}</span>
                          <span className="db-hpbar">
                            <span style={{ width: `${c.battery}%` }} />
                          </span>
                        </button>
                      ) : (
                        <div className="db-plate db-free">
                          <span className="db-p">P{slot}</span>
                          <span className="db-who">Libre</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </footer>

            {toastMsg && (
              <div className="db-toast" role="status" key={toastMsg.id}>
                <span>{toastMsg.text}</span>
                {toastMsg.action && (
                  <button
                    className="db-toast-action"
                    onClick={() => {
                      toastMsg.action!.run()
                      setToastMsg(null)
                    }}
                  >
                    {toastMsg.action.label}
                  </button>
                )}
                <button className="db-ghost-btn db-icon db-close" aria-label="OK" onClick={() => setToastMsg(null)}>
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>
      </AppContext.Provider>
    </EngineContext.Provider>
  )
}

function Tabs({
  s,
  update,
  tabsRef,
  ind,
}: {
  s: AppState
  update: (fn: (d: AppState) => void) => void
  tabsRef: RefObject<HTMLElement | null>
  ind: { x: number; w: number; ready: boolean }
}) {
  return (
    <nav className="db-tabs" ref={tabsRef} style={{ ['--x' as string]: `${ind.x}px`, ['--w' as string]: `${ind.w}px` }} aria-label="Pages">
      <span className={`db-indicator${ind.ready ? ' db-ready' : ''}`} aria-hidden="true" />
      {NAV.map((n, i) => (
        <button
          key={n.page}
          className={`db-tab${s.page === n.page ? ' db-active' : ''}`}
          data-page={n.page}
          aria-current={s.page === n.page ? 'page' : undefined}
          onClick={() => update((d) => void (d.page = n.page))}
        >
          <span className="db-tab-i">0{i + 1}</span>
          <span className="db-tab-l">{n.label}</span>
          {n.page === 'controllers' && s.pads.length > 0 && <span className="db-tab-n">{s.pads.length}</span>}
        </button>
      ))}
    </nav>
  )
}

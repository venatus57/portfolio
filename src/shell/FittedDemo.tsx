import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DEMOS } from '../demos/registry'
import { DEMO_FRAMES, type DemoId } from '../demos/types'
import { DeviceFrame, frameContentSize, frameOuterSize } from './DeviceFrame'

/** En dessous de cette largeur disponible, les démos larges passent en format étroit. */
const COMPACT_BELOW = 760
const DESKTOP_QUERY = '(min-width: 1000px)'

interface Fit {
  scale: number
  compact: boolean
}

/** Calcule la taille à laquelle le cadre tient dans la place disponible. */
function useFit(id: DemoId, cell: React.RefObject<HTMLDivElement | null>): Fit | null {
  const [fit, setFit] = useState<Fit | null>(null)

  useLayoutEffect(() => {
    const el = cell.current
    if (!el) return
    const spec = DEMO_FRAMES[id]

    const compute = () => {
      const availW = el.clientWidth
      if (availW === 0) return
      const compact = !!spec.compactSize && availW < COMPACT_BELOW
      const outer = frameOuterSize(spec.kind, frameContentSize(spec, compact))
      const desktop = window.matchMedia(DESKTOP_QUERY).matches
      const tall = spec.kind === 'phone' || compact
      // Sur grand écran, la démo doit tenir dans la fenêtre sans faire défiler la page,
      // sauf si elle en deviendrait illisible.
      const minH = tall ? 600 : outer.h * 0.8
      // La place se compte depuis la rangée des projets (repère `data-fit-top`) : c'est elle qui
      // vient en haut de la fenêtre quand on ouvre un projet. Sans repère, depuis le haut de la page.
      const anchor = document.querySelector('[data-fit-top]')
      const from = anchor ? anchor.getBoundingClientRect().top : -window.scrollY
      const top = el.getBoundingClientRect().top - from
      const room = desktop ? window.innerHeight - top - 18 : window.innerHeight - 24
      const availH = Math.max(room, minH)
      const scale = Math.round(Math.min(1, availW / outer.w, availH / outer.h) * 1000) / 1000
      setFit((prev) => (prev && prev.scale === scale && prev.compact === compact ? prev : { scale, compact }))
    }

    compute()
    const observer = new ResizeObserver(compute)
    observer.observe(el)
    window.addEventListener('resize', compute)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', compute)
    }
  }, [id, cell])

  return fit
}

/** Vrai quand la démo est à l'écran et que l'onglet du navigateur est visible. */
function useOnScreen(target: React.RefObject<HTMLDivElement | null>): boolean {
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible')

  useEffect(() => {
    const el = target.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.05,
    })
    observer.observe(el)
    const onVisibility = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [target])

  return inView && tabVisible
}

class DemoBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="pf-demo-msg">
        <p>La démo ne s’est pas chargée.</p>
        <button type="button" onClick={() => location.reload()}>
          Recharger la page
        </button>
      </div>
    )
  }
}

interface FittedDemoProps {
  id: DemoId
  setAccent: (color: string | null) => void
}

export function FittedDemo({ id, setAccent }: FittedDemoProps) {
  const cell = useRef<HTMLDivElement>(null)
  const fit = useFit(id, cell)
  const active = useOnScreen(cell)
  const spec = DEMO_FRAMES[id]
  const Demo = DEMOS[id]

  return (
    <div className="pf-device-cell" ref={cell}>
      {fit && (
        <div className="pf-device-sticky">
          <DeviceFrame spec={spec} compact={fit.compact} scale={fit.scale}>
            <DemoBoundary key={id}>
              <Suspense fallback={<div className="pf-demo-msg">Chargement de la démo…</div>}>
                <Demo
                  key={`${id}-${fit.compact}`}
                  width={frameContentSize(spec, fit.compact).w}
                  height={frameContentSize(spec, fit.compact).h}
                  compact={fit.compact}
                  active={active}
                  setAccent={setAccent}
                />
              </Suspense>
            </DemoBoundary>
          </DeviceFrame>
          <p className="pf-device-caption">Mini-version réécrite pour le web. Les données sont inventées.</p>
        </div>
      )}
    </div>
  )
}

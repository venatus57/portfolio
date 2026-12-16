import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import type { DemoProps } from '../types'
import { PhoneStatusBar } from '../../shell/PhoneStatusBar'
import './patrimoine.css'
import { buildData } from './data'
import { Future } from './Future'
import { Home } from './Home'
import { Invest } from './Invest'
import { Spending } from './Spending'
import { PtContext, TAB_ICONS } from './ui'
import type { PtCtx, TabId } from './ui'

const TABS: { id: TabId; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'spend', label: 'Dépenses' },
  { id: 'invest', label: 'Placements' },
  { id: 'future', label: 'Avenir' },
]

export default function Demo({ width, height, active }: DemoProps) {
  const [tab, setTab] = useState<TabId>('home')
  const [hidden, setHidden] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef(0)
  const [today] = useState(() => new Date())
  const data = useMemo(() => buildData(today), [today])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const toast = useCallback((text: string) => {
    window.clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(null), 3200)
  }, [])

  const ctx = useMemo<PtCtx>(
    () => ({ hidden, setHidden, today, active, width, data, go: setTab, toast }),
    [hidden, today, active, width, data, toast],
  )

  return (
    <PtContext.Provider value={ctx}>
      <div className="pt-root" style={{ width, height }}>
        <PhoneStatusBar color="#1C1B1F" />
        <main className="pt-screen" key={tab}>
          {tab === 'home' && <Home />}
          {tab === 'spend' && <Spending />}
          {tab === 'invest' && <Invest />}
          {tab === 'future' && <Future />}
        </main>

        <nav className="pt-nav" aria-label="Navigation principale">
          {TABS.map((t) => {
            const on = t.id === tab
            const Icon = t.id === 'future' ? Sparkles : TAB_ICONS[t.id]
            return (
              <button
                key={t.id}
                type="button"
                className={`pt-tab ${on ? 'is-on' : ''}`}
                aria-label={t.label}
                aria-current={on ? 'page' : undefined}
                onClick={() => setTab(t.id)}
              >
                <Icon size={24} strokeWidth={2} aria-hidden="true" />
                {on && <span className="pt-tab-label">{t.label}</span>}
              </button>
            )
          })}
        </nav>

        {message && (
          <div className="pt-toast" role="status">
            {message}
          </div>
        )}
      </div>
    </PtContext.Provider>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard, MessageSquare, BarChart3, Sparkles, QrCode, Building2, LifeBuoy, Settings,
  Search, Bell, Menu, X, CheckCircle2, AlertCircle,
} from 'lucide-react'
import '@fontsource-variable/inter'
import type { DemoProps } from '../types'
import './rm.css'
import { buildReviews, composeReply } from './data'
import type { Review, Tone } from './data'
import { RmContext } from './store'
import type { Filters, PageId, RmStore } from './store'
import { Avatar } from './ui'
import {
  AnalyticsPage, DashboardPage, LocationsPage, QrPage, ResponsesPage, ReviewsPage, StubPage,
} from './pages'

const NAV: { id: PageId; label: string; icon: typeof Menu }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'reviews', label: 'Avis', icon: MessageSquare },
  { id: 'analytics', label: 'Analytique', icon: BarChart3 },
  { id: 'responses', label: 'Réponses IA', icon: Sparkles },
  { id: 'qrcode', label: 'QR Code', icon: QrCode },
  { id: 'locations', label: 'Établissements', icon: Building2 },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'settings', label: 'Paramètres', icon: Settings },
]

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export default function Demo({ width, height, compact, active }: DemoProps) {
  const [today] = useState(() => new Date())
  const [reviews, setReviews] = useState<Review[]>(() => buildReviews(today))
  const [page, setPage] = useState<PageId>('dashboard')
  const [tone, setTone] = useState<Tone>('professional')
  const [query, setQueryState] = useState('')
  const [filters, setFilters] = useState<Filters>({ establishment: 'all', sentiment: 'all' })
  const [showAll, setShowAll] = useState(false)
  const [generating, setGenerating] = useState<ReadonlySet<string>>(new Set())
  const [drawer, setDrawer] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [toastState, setToastState] = useState<{ id: number; message: string; kind: 'ok' | 'error' } | null>(null)
  const [overlayEl, setOverlayEl] = useState<HTMLElement | null>(null)

  const timers = useRef<Set<number>>(new Set())
  const toneRef = useRef(tone)
  toneRef.current = tone
  const reviewsRef = useRef(reviews)
  reviewsRef.current = reviews
  const scrollRef = useRef<HTMLDivElement>(null)
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((t) => window.clearTimeout(t))
      pending.clear()
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [page])

  const toast = useCallback((message: string, kind: 'ok' | 'error' = 'ok') => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    setToastState({ id: Date.now(), message, kind })
    toastTimer.current = window.setTimeout(() => setToastState(null), 3800)
  }, [])

  const navigate = useCallback((next: PageId) => {
    setPage(next)
    setDrawer(false)
  }, [])

  const setQuery = useCallback((value: string) => {
    setQueryState(value)
    setShowAll(false)
  }, [])

  const patchReview = (id: string, patch: Partial<Review>) =>
    setReviews((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const generate = useCallback((id: string) => {
    setGenerating((set) => new Set(set).add(id))
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      const review = reviewsRef.current.find((r) => r.id === id)
      if (review) {
        const chosen = toneRef.current
        patchReview(id, {
          suggestion: composeReply(review, chosen, review.variant),
          suggestionTone: chosen,
          variant: review.variant + 1,
        })
      }
      setGenerating((set) => {
        const next = new Set(set)
        next.delete(id)
        return next
      })
    }, 1100)
    timers.current.add(timer)
  }, [])

  const store: RmStore = {
    compact,
    today,
    reviews,
    page,
    navigate,
    tone,
    setTone,
    query,
    setQuery,
    filters,
    setFilters,
    showAll,
    setShowAll,
    generating,
    generate,
    editSuggestion: (id, text) => patchReview(id, { suggestion: text }),
    askPublish: (id) => setConfirmId(id),
    publish: (id) => {
      patchReview(id, { responded: true })
      setConfirmId(null)
      toast('Réponse publiée (démonstration — rien n\'est envoyé à Google)')
    },
    toast,
    overlayEl,
  }

  const pending = useMemo(() => reviews.filter((r) => !r.responded).length, [reviews])
  const confirming = confirmId ? reviews.find((r) => r.id === confirmId) ?? null : null

  useEffect(() => {
    if (!confirming) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirming])

  const monthName = capitalize(today.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))
  const TITLES: Record<PageId, [string, string]> = {
    dashboard: ['Tableau de bord', `Vue d'ensemble — ${monthName}`],
    reviews: ['Avis', 'Consultez et répondez à vos avis'],
    analytics: ['Analytique', 'Performance sur les 12 derniers mois'],
    responses: ['Réponses IA', 'Choisissez le ton de vos réponses'],
    qrcode: ['QR Code', 'Invitez vos clients à laisser un avis'],
    locations: ['Établissements', 'Vos commerces et leur note'],
    support: ['Support', 'Aide et contact'],
    settings: ['Paramètres', 'Compte et préférences'],
  }
  const [title, subtitle] = TITLES[page]

  const onSearch = (value: string) => {
    setQuery(value)
    if (value.trim() && page !== 'reviews') setPage('reviews')
  }

  const sidebar = (
    <nav className="rm-sidebar-inner" aria-label="Navigation principale">
      <div className="rm-brand">
        <span className="rm-logo">RM</span>
        <span className="rm-brand-name">
          <span>Review</span><span className="rm-brand-blue">Master</span>
        </span>
        {compact && (
          <button className="rm-icon-btn rm-brand-close" onClick={() => setDrawer(false)} aria-label="Fermer le menu">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <ul className="rm-nav">
        {NAV.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <button className={`rm-nav-item ${page === id ? 'is-active' : ''}`} onClick={() => navigate(id)} aria-current={page === id ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {id === 'reviews' && pending > 0 && <span className="rm-nav-count">{pending}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="rm-plan">
        <strong>Démo au plan Pro</strong>
        <span>Toutes les pages sont visibles. Rien n'est envoyé.</span>
      </div>
    </nav>
  )

  const searchBox = (
    <label className="rm-search">
      <Search size={15} aria-hidden="true" />
      <input
        type="search"
        placeholder="Rechercher..."
        aria-label="Rechercher dans les avis"
        value={query}
        onChange={(e) => onSearch(e.target.value)}
      />
    </label>
  )

  let body: React.ReactNode
  switch (page) {
    case 'dashboard': body = <DashboardPage />; break
    case 'reviews': body = <ReviewsPage />; break
    case 'analytics': body = <AnalyticsPage />; break
    case 'responses': body = <ResponsesPage />; break
    case 'qrcode': body = <QrPage />; break
    case 'locations': body = <LocationsPage />; break
    default: body = <StubPage title={title} />
  }

  return (
    <RmContext.Provider value={store}>
      <div
        className={`rm-root ${compact ? 'is-compact' : ''} ${active ? '' : 'is-paused'}`}
        style={{ width, height }}
      >
        <div className="rm-demo-banner" role="note">
          <strong>Mode démo</strong> — Données fictives pour découvrir la plateforme.
        </div>
        <div className="rm-frame">
          {!compact && <aside className="rm-sidebar">{sidebar}</aside>}
          <div className="rm-column">
            <header className="rm-header">
              {compact && (
                <button className="rm-icon-btn" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu">
                  <Menu size={20} aria-hidden="true" />
                </button>
              )}
              <div className="rm-header-title">
                <h2>{title}</h2>
                <p className="rm-muted">{subtitle}</p>
              </div>
              {!compact && searchBox}
              <button className="rm-icon-btn" aria-label="Notifications">
                <Bell size={18} aria-hidden="true" />
              </button>
              <Avatar initials="A" tint="blue" size={compact ? 32 : 34} />
            </header>
            {compact && <div className="rm-search-row">{searchBox}</div>}
            <main className="rm-content" ref={scrollRef} key={page}>
              {body}
            </main>
          </div>
        {compact && (
            <>
              <div className={`rm-scrim ${drawer ? 'is-open' : ''}`} onClick={() => setDrawer(false)} aria-hidden="true" />
              <aside className={`rm-drawer ${drawer ? 'is-open' : ''}`} aria-hidden={!drawer} {...(drawer ? {} : { inert: true })}>
                {sidebar}
              </aside>
            </>
          )}
        </div>

        <div className="rm-overlay" ref={setOverlayEl}>
          {confirming && (
            <div className="rm-modal-wrap" onClick={() => setConfirmId(null)}>
              <div className="rm-modal" role="dialog" aria-modal="true" aria-labelledby="rm-modal-title" onClick={(e) => e.stopPropagation()}>
                <h3 id="rm-modal-title">Publier cette réponse ?</h3>
                <p className="rm-modal-quote">{confirming.suggestion}</p>
                <p className="rm-modal-note">Démonstration : rien ne sera envoyé à Google.</p>
                <div className="rm-actions rm-actions-end">
                  <button className="rm-btn rm-btn-ghost" onClick={() => setConfirmId(null)} autoFocus>
                    Annuler
                  </button>
                  <button className="rm-btn rm-btn-primary" onClick={() => store.publish(confirming.id)}>
                    Publier
                  </button>
                </div>
              </div>
            </div>
          )}
          {toastState && (
            <div className={`rm-toast ${toastState.kind === 'error' ? 'is-error' : ''}`} role="status" key={toastState.id}>
              {toastState.kind === 'error' ? <AlertCircle size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
              <span>{toastState.message}</span>
            </div>
          )}
        </div>
      </div>
    </RmContext.Provider>
  )
}

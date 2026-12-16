import { useEffect, useMemo, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import { Download, Copy, Construction, Search } from 'lucide-react'
import { ESTABLISHMENTS, TEMPLATES, TONES, composeReply, establishmentById, fold } from './data'
import type { Review, Tone } from './data'
import { computeStats, formatPct, formatRating, monthlyBuckets, periodLabel } from './stats'
import { useRm } from './store'
import { Avatar, Card, ReviewRow, Stars } from './ui'

const BAR_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f97316', '#f87171']

function Kpi({ label, value, sub, delay, children }: { label: string; value: string; sub: string; delay: number; children?: React.ReactNode }) {
  return (
    <Card className="rm-kpi" delay={delay}>
      <div className="rm-kpi-label">{label}</div>
      <div className="rm-kpi-value">
        {value}
        {children}
      </div>
      <div className="rm-muted rm-kpi-sub">{sub}</div>
    </Card>
  )
}

function MonthChart({ reviews, today }: { reviews: Review[]; today: Date }) {
  const buckets = monthlyBuckets(reviews, today)
  const max = Math.max(4, ...buckets.map((b) => b.count))
  const W = 520
  const H = 190
  const top = 16
  const bottom = 26
  const plotH = H - top - bottom
  const step = W / 12
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t))
  return (
    <svg className="rm-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Nombre d'avis par mois sur les 12 derniers mois">
      {ticks.map((t) => {
        const y = top + plotH - (t / max) * plotH
        return (
          <g key={t}>
            <line x1="0" x2={W} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
            <text x="0" y={y - 3} fontSize="10" fill="#94a3b8">{t}</text>
          </g>
        )
      })}
      {buckets.map((b, i) => {
        const h = (b.count / max) * plotH
        const x = i * step + step * 0.22
        const w = step * 0.56
        return (
          <g key={b.long}>
            <title>{`${b.long} : ${b.count} avis`}</title>
            <rect x={x} y={top + plotH - h} width={w} height={Math.max(h, 0)} rx="4" fill="#3b82f6" />
            {b.count > 0 && (
              <text x={x + w / 2} y={top + plotH - h - 4} fontSize="10" fontWeight="600" fill="#475569" textAnchor="middle">
                {b.count}
              </text>
            )}
            <text x={i * step + step / 2} y={H - 8} fontSize="10.5" fill="#64748b" textAnchor="middle">{b.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function Distribution({ reviews }: { reviews: Review[] }) {
  const stats = computeStats(reviews)
  return (
    <div className="rm-dist">
      {stats.distribution.map((d, i) => (
        <div className="rm-dist-row" key={d.stars}>
          <span className="rm-dist-stars">{d.stars} ★</span>
          <span className="rm-dist-track">
            <span className="rm-dist-fill" style={{ width: `${d.percentage}%`, background: BAR_COLORS[i] }} />
          </span>
          <span className="rm-dist-count">{d.count}</span>
          <span className="rm-muted rm-dist-pct">{formatPct(d.percentage, stats.total)}</span>
        </div>
      ))}
    </div>
  )
}

function Donut({ reviews }: { reviews: Review[] }) {
  const stats = computeStats(reviews)
  const colors = ['#10b981', '#f59e0b', '#ef4444']
  const R = 52
  const C = 2 * Math.PI * R
  let offset = 0
  return (
    <div className="rm-donut-wrap">
      <svg className="rm-donut" viewBox="0 0 140 140" role="img" aria-label={`${stats.positivePct} % d'avis positifs`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="18" />
        {stats.sentiments.map((s, i) => {
          const len = s.share * C
          const circle = (
            <circle
              key={s.key}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={colors[i]}
              strokeWidth="18"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          )
          offset += len
          return circle
        })}
        <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="800" fill="#0f172a">{formatPct(stats.positivePct, stats.total)}</text>
        <text x="70" y="86" textAnchor="middle" fontSize="10" fill="#64748b">positifs</text>
      </svg>
      <ul className="rm-legend">
        {stats.sentiments.map((s, i) => (
          <li key={s.key}>
            <span className="rm-dot" style={{ background: colors[i] }} />
            <span className="rm-legend-label">{s.label}</span>
            <strong>{s.count}</strong>
            <span className="rm-muted">{formatPct(s.percentage, stats.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function DashboardPage() {
  const rm = useRm()
  const stats = computeStats(rm.reviews)
  const latest = rm.reviews.slice(0, 3)
  return (
    <div className="rm-page">
      <div className="rm-grid rm-grid-kpi">
        <Kpi label="Note moyenne" value={formatRating(stats.avg, stats.total)} sub="sur 5, tous établissements" delay={0}>
          <Stars value={stats.avg} size={15} />
        </Kpi>
        <Kpi label="Nombre d'avis" value={String(stats.total)} sub="sur les 12 derniers mois" delay={1} />
        <Kpi label="Taux de réponse" value={formatPct(stats.responseRate, stats.total)} sub={`${stats.responded} avis sur ${stats.total} ont une réponse`} delay={2} />
        <Kpi label="Score de satisfaction" value={formatPct(stats.positivePct, stats.total)} sub="d'avis de 4 à 5 étoiles" delay={3} />
      </div>
      <div className="rm-grid rm-grid-two">
        <Card delay={4}>
          <h3 className="rm-card-title">Avis par mois</h3>
          <p className="rm-muted rm-card-sub">{periodLabel(rm.today)}</p>
          <MonthChart reviews={rm.reviews} today={rm.today} />
        </Card>
        <Card delay={5}>
          <h3 className="rm-card-title">Répartition des notes</h3>
          <p className="rm-muted rm-card-sub">{stats.total} avis au total</p>
          <Distribution reviews={rm.reviews} />
        </Card>
      </div>
      <Card delay={6} className="rm-list-card">
        <div className="rm-card-headline">
          <h3 className="rm-card-title">Derniers avis</h3>
          <button className="rm-link" onClick={() => rm.navigate('reviews')}>Voir tous les avis</button>
        </div>
        {latest.map((r) => (
          <ReviewRow key={r.id} review={r} />
        ))}
      </Card>
    </div>
  )
}

export function ReviewsPage() {
  const rm = useRm()
  const { filters, showAll, query } = rm
  const filtered = useMemo(() => {
    const q = fold(query.trim())
    return rm.reviews.filter((r) => {
      if (filters.establishment !== 'all' && r.establishmentId !== filters.establishment) return false
      if (filters.sentiment !== 'all' && r.sentiment !== filters.sentiment) return false
      if (q && !fold(`${r.author} ${r.text} ${establishmentById(r.establishmentId).name}`).includes(q)) return false
      return true
    })
  }, [rm.reviews, filters, query])
  const visible = showAll ? filtered : filtered.slice(0, 4)
  const hidden = filtered.length - visible.length
  const dirty = filters.establishment !== 'all' || filters.sentiment !== 'all' || query.trim() !== ''

  return (
    <div className="rm-page">
      <Card className="rm-filters" delay={0}>
        <label className="rm-field">
          <span className="rm-sr">Établissement</span>
          <select
            className="rm-select"
            value={filters.establishment}
            onChange={(e) => {
              rm.setFilters({ ...filters, establishment: e.target.value })
              rm.setShowAll(false)
            }}
          >
            <option value="all">Tous les établissements</option>
            {ESTABLISHMENTS.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </label>
        <label className="rm-field">
          <span className="rm-sr">Sentiment</span>
          <select
            className="rm-select"
            value={filters.sentiment}
            onChange={(e) => {
              rm.setFilters({ ...filters, sentiment: e.target.value as typeof filters.sentiment })
              rm.setShowAll(false)
            }}
          >
            <option value="all">Tous les sentiments</option>
            <option value="positive">Positif</option>
            <option value="neutral">Neutre</option>
            <option value="negative">Négatif</option>
          </select>
        </label>
        <button
          className="rm-btn rm-btn-ghost"
          disabled={!dirty}
          onClick={() => {
            rm.setFilters({ establishment: 'all', sentiment: 'all' })
            rm.setQuery('')
            rm.setShowAll(false)
          }}
        >
          Réinitialiser
        </button>
        <span className="rm-muted rm-filters-count">{filtered.length} avis{query.trim() ? ` pour « ${query.trim()} »` : ''}</span>
      </Card>

      <Card delay={1} className="rm-list-card">
        {visible.length === 0 ? (
          <div className="rm-empty">
            <Search size={22} aria-hidden="true" />
            <strong>Aucun avis ne correspond</strong>
            <span className="rm-muted">Essayez d'autres filtres ou une autre recherche.</span>
          </div>
        ) : (
          visible.map((r) => <ReviewRow key={r.id} review={r} />)
        )}
        {hidden > 0 && (
          <button className="rm-more" onClick={() => rm.setShowAll(true)}>
            Voir {hidden} avis de plus
          </button>
        )}
        {showAll && filtered.length > 4 && (
          <button className="rm-more" onClick={() => rm.setShowAll(false)}>
            Réduire la liste
          </button>
        )}
      </Card>
    </div>
  )
}

export function AnalyticsPage() {
  const rm = useRm()
  const stats = computeStats(rm.reviews)
  return (
    <div className="rm-page">
      <Card delay={0}>
        <h3 className="rm-card-title">Avis par mois</h3>
        <p className="rm-muted rm-card-sub">{periodLabel(rm.today)}</p>
        <MonthChart reviews={rm.reviews} today={rm.today} />
      </Card>
      <div className="rm-grid rm-grid-two">
        <Card delay={1}>
          <h3 className="rm-card-title">Répartition des notes</h3>
          <p className="rm-muted rm-card-sub">Note moyenne {formatRating(stats.avg, stats.total)} sur {stats.total} avis</p>
          <Distribution reviews={rm.reviews} />
        </Card>
        <Card delay={2}>
          <h3 className="rm-card-title">Analyse des sentiments</h3>
          <p className="rm-muted rm-card-sub">4-5 ★ positif · 3 ★ neutre · 1-2 ★ négatif</p>
          <Donut reviews={rm.reviews} />
        </Card>
      </div>
    </div>
  )
}

export function ResponsesPage() {
  const rm = useRm()
  const sample = rm.reviews.find((r) => r.detail) ?? rm.reviews[0]
  const tone: Tone = rm.tone
  return (
    <div className="rm-page">
      <Card delay={0}>
        <h3 className="rm-card-title">Ton des réponses</h3>
        <p className="rm-muted rm-card-sub">S'applique aux prochaines suggestions générées.</p>
        <div className="rm-tones" role="radiogroup" aria-label="Ton des réponses">
          {TONES.map((t) => (
            <button
              key={t.value}
              role="radio"
              aria-checked={tone === t.value}
              className={`rm-tone ${tone === t.value ? 'is-on' : ''}`}
              onClick={() => rm.setTone(t.value)}
            >
              <strong>{t.label}</strong>
              <span>{t.desc}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card delay={1}>
        <h3 className="rm-card-title">Aperçu</h3>
        <p className="rm-muted rm-card-sub">Exemple pré-écrit, pour l'avis de {sample.author} ({sample.rating} ★)</p>
        <div className="rm-suggestion">
          <div className="rm-suggestion-label">Suggestion IA (exemple pré-écrit)</div>
          <p className="rm-suggestion-text">{composeReply(sample, tone, 0)}</p>
        </div>
      </Card>
      <Card delay={2}>
        <h3 className="rm-card-title">Réponses types</h3>
        <p className="rm-muted rm-card-sub">Modèles de départ, selon la note de l'avis.</p>
        <div className="rm-templates">
          {TEMPLATES.map((t) => (
            <div className="rm-template" key={t.id}>
              <div className="rm-template-head">
                <strong>{t.name}</strong>
                <span className="rm-muted">{t.hint}</span>
              </div>
              <p>{t.content}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

const QR_COLORS = [
  { name: 'Noir', value: '#0f172a' },
  { name: 'Bleu', value: '#2563eb' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Vert', value: '#059669' },
  { name: 'Rouge', value: '#dc2626' },
]

function drawQr(canvas: HTMLCanvasElement, text: string, color: string) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const n = qr.getModuleCount()
  const margin = 3
  const cell = Math.floor(600 / (n + margin * 2))
  const size = cell * (n + margin * 2)
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = color
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell)
    }
  }
}

export function QrPage() {
  const rm = useRm()
  const [placeId, setPlaceId] = useState(ESTABLISHMENTS[0].id)
  const [color, setColor] = useState(QR_COLORS[0].value)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const place = establishmentById(placeId)

  useEffect(() => {
    if (canvasRef.current) drawQr(canvasRef.current, place.url, color)
  }, [place.url, color])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const href = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = href
      a.download = `qr-code-${place.id}-demo.png`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(href), 1000)
      rm.toast('QR Code téléchargé (image PNG)')
    }, 'image/png')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(place.url)
      rm.toast('Lien copié dans le presse-papiers')
    } catch {
      rm.toast('Copie impossible ici : sélectionnez le lien à la main', 'error')
    }
  }

  return (
    <div className="rm-page">
      <div className="rm-grid rm-grid-qr">
        <Card delay={0}>
          <h3 className="rm-card-title">Personnaliser</h3>
          <p className="rm-muted rm-card-sub">Choisissez l'établissement et la couleur.</p>
          <label className="rm-label" htmlFor="rm-qr-place">Établissement</label>
          <select id="rm-qr-place" className="rm-select rm-select-full" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            {ESTABLISHMENTS.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          <div className="rm-label">Couleur</div>
          <div className="rm-swatches" role="radiogroup" aria-label="Couleur du QR code">
            {QR_COLORS.map((c) => (
              <button
                key={c.value}
                role="radio"
                aria-checked={color === c.value}
                aria-label={c.name}
                title={c.name}
                className={`rm-swatch ${color === c.value ? 'is-on' : ''}`}
                style={{ background: c.value }}
                onClick={() => setColor(c.value)}
              />
            ))}
          </div>
          <div className="rm-label">Lien encodé</div>
          <code className="rm-link-box">{place.url}</code>
          <p className="rm-muted rm-note">Ce lien est un exemple : il ne mène à aucune vraie page d'avis.</p>
        </Card>
        <Card delay={1} className="rm-qr-card">
          <div className="rm-qr-frame">
            <canvas ref={canvasRef} className="rm-qr-canvas" aria-label={`QR code de ${place.name}`} />
            <strong>{place.name}</strong>
            <span className="rm-muted">Scannez pour laisser un avis</span>
          </div>
          <div className="rm-actions rm-actions-center">
            <button className="rm-btn rm-btn-primary" onClick={download}>
              <Download size={15} aria-hidden="true" /> Télécharger
            </button>
            <button className="rm-btn rm-btn-ghost" onClick={copy}>
              <Copy size={15} aria-hidden="true" /> Copier le lien
            </button>
          </div>
          <p className="rm-muted rm-note">
            {place.scans} scans au total, dont {place.scansThisMonth} ce mois-ci (chiffres d'exemple).
          </p>
        </Card>
      </div>
    </div>
  )
}

export function LocationsPage() {
  const rm = useRm()
  return (
    <div className="rm-page">
      <div className="rm-grid rm-grid-three">
        {ESTABLISHMENTS.map((e, i) => {
          const mine = rm.reviews.filter((r) => r.establishmentId === e.id)
          const stats = computeStats(mine)
          return (
            <Card key={e.id} delay={i} className="rm-place">
              <div className="rm-place-head">
                <Avatar initials={e.name.charAt(0) + (e.name.split(' ')[1] ?? ' ').charAt(0)} tint={e.tint} size={44} />
                <div>
                  <strong>{e.name}</strong>
                  <div className="rm-muted">{e.kind}</div>
                </div>
              </div>
              <div className="rm-place-rating">
                <span className="rm-place-note">{formatRating(stats.avg, stats.total)}</span>
                <Stars value={stats.avg} size={16} />
                <span className="rm-muted">{stats.total} avis</span>
              </div>
              <dl className="rm-place-facts">
                <div><dt>Taux de réponse</dt><dd>{formatPct(stats.responseRate, stats.total)}</dd></div>
                <div><dt>Avis positifs</dt><dd>{formatPct(stats.positivePct, stats.total)}</dd></div>
              </dl>
              <p className="rm-muted rm-place-address">{e.address}</p>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function StubPage({ title }: { title: string }) {
  return (
    <div className="rm-page">
      <Card delay={0} className="rm-stub">
        <Construction size={28} aria-hidden="true" />
        <h3 className="rm-card-title">{title} : pas dans cette mini-version</h3>
        <p className="rm-muted">Cette démonstration montre le tableau de bord, les avis, les réponses, l'analytique, le QR code et les établissements.</p>
      </Card>
    </div>
  )
}

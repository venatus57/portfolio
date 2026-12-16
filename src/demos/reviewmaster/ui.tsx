import { useState } from 'react'
import { MapPin, Sparkles, Loader2, Check } from 'lucide-react'
import type { Review, Sentiment } from './data'
import { establishmentById, formatDate, toneLabel } from './data'
import { useRm } from './store'

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="rm-stars" role="img" aria-label={`${Math.round(value * 10) / 10} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M10 1.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L10 14.6 4.8 17.5 6 11.7 1.6 7.7l5.9-.7z"
            fill={i <= Math.round(value) ? '#fbbf24' : '#e2e8f0'}
          />
        </svg>
      ))}
    </span>
  )
}

const SENTIMENT_LABEL: Record<Sentiment, string> = {
  positive: 'Positif',
  neutral: 'Neutre',
  negative: 'Négatif',
}

export function SentimentBadge({ value }: { value: Sentiment }) {
  const tone = value === 'positive' ? 'green' : value === 'neutral' ? 'amber' : 'red'
  return <span className={`rm-badge rm-badge-${tone}`}>{SENTIMENT_LABEL[value]}</span>
}

export function StatusBadge({ responded }: { responded: boolean }) {
  return responded ? (
    <span className="rm-badge rm-badge-green">Répondu</span>
  ) : (
    <span className="rm-badge rm-badge-gray">En attente</span>
  )
}

export function Avatar({ initials, tint, size = 40 }: { initials: string; tint: string; size?: number }) {
  return (
    <span
      className={`rm-avatar rm-tint-${tint}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

export function Card({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  return (
    <section className={`rm-card rm-rise ${className}`} style={{ animationDelay: `${delay * 0.08}s` }}>
      {children}
    </section>
  )
}

export function ReviewRow({ review }: { review: Review }) {
  const rm = useRm()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const est = establishmentById(review.establishmentId)
  const busy = rm.generating.has(review.id)

  return (
    <article className="rm-review">
      <Avatar initials={review.initials} tint={review.tint} />
      <div className="rm-review-main">
        <div className="rm-review-head">
          <strong className="rm-review-name">{review.author}</strong>
          <Stars value={review.rating} />
          <span className="rm-muted rm-review-date">{formatDate(review.date)}</span>
          <span className="rm-badge rm-badge-blue">Google</span>
        </div>
        <div className="rm-review-place">
          <MapPin size={12} aria-hidden="true" /> {est.name}
        </div>
        <p className="rm-review-text">{review.text}</p>
        <div className="rm-review-badges">
          <SentimentBadge value={review.sentiment} />
          <StatusBadge responded={review.responded} />
        </div>

        {!review.responded && !review.suggestion && (
          <button className="rm-btn rm-btn-primary rm-btn-sm" disabled={busy} onClick={() => rm.generate(review.id)}>
            {busy ? <Loader2 size={14} className="rm-spin" aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
            {busy ? 'Génération en cours...' : 'Générer une réponse IA'}
          </button>
        )}

        {!review.responded && review.suggestion && (
          <div className="rm-suggestion">
            <div className="rm-suggestion-label">
              <Sparkles size={12} aria-hidden="true" /> Suggestion IA (exemple pré-écrit)
              {review.suggestionTone && <span className="rm-suggestion-tone">Ton : {toneLabel(review.suggestionTone)}</span>}
            </div>
            {editing ? (
              <>
                <textarea
                  className="rm-textarea"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={4}
                  aria-label="Modifier la réponse"
                />
                <div className="rm-actions">
                  <button
                    className="rm-btn rm-btn-primary rm-btn-sm"
                    disabled={draft.trim().length === 0}
                    onClick={() => {
                      rm.editSuggestion(review.id, draft.trim())
                      setEditing(false)
                    }}
                  >
                    <Check size={14} aria-hidden="true" /> Enregistrer
                  </button>
                  <button className="rm-btn rm-btn-ghost rm-btn-sm" onClick={() => setEditing(false)}>
                    Annuler
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="rm-suggestion-text">{busy ? 'Génération en cours...' : review.suggestion}</p>
                <div className="rm-actions">
                  <button className="rm-btn rm-btn-primary rm-btn-sm" disabled={busy} onClick={() => rm.askPublish(review.id)}>
                    Utiliser cette réponse
                  </button>
                  <button
                    className="rm-btn rm-btn-ghost rm-btn-sm"
                    disabled={busy}
                    onClick={() => {
                      setDraft(review.suggestion ?? '')
                      setEditing(true)
                    }}
                  >
                    Modifier
                  </button>
                  <button className="rm-btn rm-btn-ghost rm-btn-sm" disabled={busy} onClick={() => rm.generate(review.id)}>
                    Régénérer
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {review.responded && review.suggestion && (
          <div className="rm-reply">
            <div className="rm-reply-label">Votre réponse (publiée en démonstration)</div>
            <p className="rm-suggestion-text">{review.suggestion}</p>
          </div>
        )}
      </div>
    </article>
  )
}

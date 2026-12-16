import type { Review, Sentiment } from './data'

export interface Stats {
  total: number
  avg: number
  responded: number
  /** Part des avis ayant une réponse, en %. */
  responseRate: number
  positive: number
  neutral: number
  negative: number
  positivePct: number
  negativePct: number
  distribution: { stars: number; count: number; percentage: number }[]
  sentiments: { key: Sentiment; label: string; count: number; percentage: number; share: number }[]
}

/** Tous les chiffres affichés viennent de ce calcul, sur la liste d'avis. */
export function computeStats(reviews: Review[]): Stats {
  const total = reviews.length
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0)
  const count = (s: Sentiment) => reviews.filter((r) => r.sentiment === s).length
  const positive = count('positive')
  const neutral = count('neutral')
  const negative = count('negative')
  const responded = reviews.filter((r) => r.responded).length
  const share = (n: number) => (total > 0 ? n / total : 0)

  return {
    total,
    avg: total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0,
    responded,
    responseRate: pct(responded),
    positive,
    neutral,
    negative,
    positivePct: pct(positive),
    negativePct: pct(negative),
    distribution: [5, 4, 3, 2, 1].map((stars) => {
      const n = reviews.filter((r) => r.rating === stars).length
      return { stars, count: n, percentage: pct(n) }
    }),
    sentiments: [
      { key: 'positive', label: 'Positifs (4-5 ★)', count: positive, percentage: pct(positive), share: share(positive) },
      { key: 'neutral', label: 'Neutres (3 ★)', count: neutral, percentage: pct(neutral), share: share(neutral) },
      { key: 'negative', label: 'Négatifs (1-2 ★)', count: negative, percentage: pct(negative), share: share(negative) },
    ],
  }
}

const SHORT_MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']

export interface MonthBucket {
  label: string
  /** « mars 2026 », pour l'info-bulle. */
  long: string
  count: number
}

/** Les 12 derniers mois, du plus ancien au mois en cours. */
export function monthlyBuckets(reviews: Review[], today: Date): MonthBucket[] {
  return Array.from({ length: 12 }, (_, k) => {
    const first = new Date(today.getFullYear(), today.getMonth() - (11 - k), 1)
    const count = reviews.filter(
      (r) => r.date.getFullYear() === first.getFullYear() && r.date.getMonth() === first.getMonth(),
    ).length
    return {
      label: SHORT_MONTHS[first.getMonth()],
      long: first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      count,
    }
  })
}

/** « janv. 2026 – déc. 2026 » */
export function periodLabel(today: Date): string {
  const short = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })
  return `${short(new Date(today.getFullYear(), today.getMonth() - 11, 1))} – ${short(today)}`
}

/** « 4,3 » : une décimale, à la française. */
export function formatRating(avg: number, total: number): string {
  return total > 0 ? avg.toFixed(1).replace('.', ',') : '—'
}

export function formatPct(value: number, total: number): string {
  return total > 0 ? `${value} %` : '—'
}

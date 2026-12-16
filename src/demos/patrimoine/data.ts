// Données entièrement fictives, calculées à partir d'aujourd'hui.
import { addDays, addMonths, daysBetween, startOfDay } from './format'
import { gaussianSource } from './random'

export type CatId = 'courses' | 'transport' | 'loisirs' | 'abos' | 'logement'
export type Tone = 'violet' | 'violetSoft' | 'butter' | 'mint' | 'peach' | 'sky'

export const CATS: { id: CatId; label: string; tone: Tone }[] = [
  { id: 'courses', label: 'Courses', tone: 'mint' },
  { id: 'transport', label: 'Transport', tone: 'sky' },
  { id: 'loisirs', label: 'Loisirs', tone: 'peach' },
  { id: 'abos', label: 'Abonnements', tone: 'violetSoft' },
  { id: 'logement', label: 'Logement', tone: 'butter' },
]

export interface Payment {
  id: number
  label: string
  cat: CatId
  amount: number
  date: Date
  pending: boolean
}

// [jours avant aujourd'hui, libellé, catégorie, montant]
const RAW: [number, string, CatId, number][] = [
  [0, 'Supermarché', 'courses', 38.4],
  [1, 'Boulangerie', 'courses', 6.8],
  [1, 'Carte de transport', 'transport', 17.5],
  [2, 'Cinéma', 'loisirs', 23],
  [3, 'Abonnement musique', 'abos', 10.99],
  [4, 'Supermarché', 'courses', 61.25],
  [5, 'Station-service', 'transport', 48.7],
  [6, 'Restaurant', 'loisirs', 32.4],
  [8, 'Marché', 'courses', 24.3],
  [9, 'Abonnement vidéo', 'abos', 13.49],
  [10, 'Supermarché', 'courses', 54.1],
  [11, 'Loyer', 'logement', 380],
  [12, 'Application de trajet', 'transport', 9.6],
  [13, 'Supermarché', 'courses', 47.85],
  [14, 'Jeux vidéo', 'loisirs', 29.99],
  [15, 'Boulangerie', 'courses', 5.4],
  [16, 'Forfait mobile', 'abos', 9.99],
  [18, 'Supermarché', 'courses', 58.3],
  [19, 'Billet de train', 'transport', 32],
  [20, 'Concert', 'loisirs', 45],
  [21, 'Assurance logement', 'logement', 24],
  [22, 'Marché', 'courses', 19.7],
  [24, 'Supermarché', 'courses', 63.15],
  [26, 'Station-service', 'transport', 52.4],
  [27, 'Abonnement sport', 'abos', 24.9],
  [28, 'Bar', 'loisirs', 18.5],
  [29, 'Supermarché', 'courses', 44.6],
  [33, 'Supermarché', 'courses', 51.2],
  [36, 'Station-service', 'transport', 46.3],
  [38, 'Restaurant', 'loisirs', 41.8],
  [40, 'Abonnement musique', 'abos', 10.99],
  [41, 'Loyer', 'logement', 380],
  [44, 'Supermarché', 'courses', 57.9],
]

export interface Recurring {
  label: string
  day: number
  amount: number
  next: Date
}

const RECURRING: [string, number, number][] = [
  ['Loyer', 5, 380],
  ['Abonnement musique', 3, 10.99],
  ['Abonnement vidéo', 9, 13.49],
  ['Forfait mobile', 14, 9.99],
  ['Assurance logement', 21, 24],
  ['Abonnement sport', 27, 24.9],
]

export interface BankAccount {
  name: string
  sub: string
  amount: number
  tone: Tone
  icon: 'wallet' | 'landmark'
}

export interface Position {
  code: string
  name: string
  account: 'cto' | 'pea'
  parts: number
  price: number
  /** Performance depuis l'achat (fraction). */
  perf: number
}

const POSITIONS: Position[] = [
  { code: 'EM', name: 'ETF Monde', account: 'cto', parts: 21.384, price: 98.62, perf: 0.094 },
  { code: 'ES', name: 'ETF S&P 500', account: 'cto', parts: 12.9, price: 71.35, perf: 0.121 },
  { code: 'VS', name: 'Vertalis Santé', account: 'cto', parts: 6, price: 84.1, perf: -0.031 },
  { code: 'EE', name: 'ETF Europe', account: 'pea', parts: 18.2, price: 44.05, perf: 0.047 },
  { code: 'HR', name: 'Helios Réseaux', account: 'pea', parts: 1.89, price: 129.5, perf: 0.203 },
]

export interface PositionView extends Position {
  value: number
  gain: number
}

export interface InvestAccount {
  name: string
  cash: number
  value: number
  tone: Tone
}

export interface Data {
  periodStart: Date
  periodEnd: Date
  budget: number
  spent: number
  remaining: number
  perDay: number
  usual: number
  payments: Payment[]
  periodPayments: Payment[]
  catTotals: { id: CatId; label: string; tone: Tone; total: number }[]
  recurring: Recurring[]
  recurringTotal: number
  bank: BankAccount[]
  invest: {
    accounts: InvestAccount[]
    positions: PositionView[]
    total: number
    gain: number
    gainPct: number
    dividendsYear: number
    dividendsNext: number
    planAmount: number
    planDay: number
    planNext: Date
    planName: string
    taxGains: number
    taxDividends: number
  }
}

const BUDGET = 1450

export function buildData(todayIn: Date): Data {
  const today = startOfDay(todayIn)

  // Période : du dernier 5 (au moins 4 jours écoulés) au 5 suivant.
  let periodStart = new Date(today.getFullYear(), today.getMonth(), 5)
  while (daysBetween(periodStart, today) < 4) periodStart = addMonths(periodStart, -1)
  const periodEnd = addMonths(periodStart, 1)

  const payments: Payment[] = RAW.map(([ago, label, cat, amount], i) => ({
    id: i,
    label,
    cat,
    amount,
    date: addDays(today, -ago),
    pending: ago === 0,
  }))
  const periodPayments = payments.filter((p) => daysBetween(periodStart, p.date) >= 0)
  const spent = periodPayments.reduce((s, p) => s + p.amount, 0)
  const remaining = Math.max(0, BUDGET - spent)
  const daysLeft = Math.max(1, daysBetween(today, periodEnd))

  const catTotals = CATS.map((c) => ({
    ...c,
    total: periodPayments.filter((p) => p.cat === c.id).reduce((s, p) => s + p.amount, 0),
  })).sort((a, b) => b.total - a.total)

  const recurring: Recurring[] = RECURRING.map(([label, day, amount]) => {
    let next = new Date(today.getFullYear(), today.getMonth(), day)
    if (daysBetween(today, next) < 0) next = addMonths(next, 1)
    return { label, day, amount, next }
  }).sort((a, b) => a.next.getTime() - b.next.getTime())

  const positions: PositionView[] = POSITIONS.map((p) => {
    const value = p.parts * p.price
    return { ...p, value, gain: value - value / (1 + p.perf) }
  })
  const cash = { cto: 80.1, pea: 12.35 }
  const accounts: InvestAccount[] = (['cto', 'pea'] as const).map((id) => ({
    name: id === 'cto' ? 'Compte-titres' : 'PEA',
    cash: cash[id],
    value: positions.filter((p) => p.account === id).reduce((s, p) => s + p.value, 0) + cash[id],
    tone: id === 'cto' ? 'violetSoft' : 'sky',
  }))
  const total = accounts.reduce((s, a) => s + a.value, 0)
  const posValue = positions.reduce((s, p) => s + p.value, 0)
  const gain = positions.reduce((s, p) => s + p.gain, 0)
  const planDay = 3
  let planNext = new Date(today.getFullYear(), today.getMonth(), planDay)
  if (daysBetween(today, planNext) < 0) planNext = addMonths(planNext, 1)

  return {
    periodStart,
    periodEnd,
    budget: BUDGET,
    spent,
    remaining,
    perDay: remaining / daysLeft,
    usual: spent / 1.08,
    payments,
    periodPayments,
    catTotals,
    recurring,
    recurringTotal: RECURRING.reduce((s, r) => s + r[2], 0),
    bank: [
      { name: 'Compte courant', sub: 'à jour il y a 5 min', amount: 1284.6, tone: 'mint', icon: 'wallet' },
      { name: 'Livret A', sub: 'lu il y a 2 h', amount: 3150, tone: 'sky', icon: 'landmark' },
    ],
    invest: {
      accounts,
      positions,
      total,
      gain,
      gainPct: gain / (posValue - gain),
      dividendsYear: 46.8,
      dividendsNext: 112.4,
      planAmount: 80,
      planDay,
      planNext,
      planName: 'ETF S&P 500',
      taxGains: 310,
      taxDividends: 46.8,
    },
  }
}

// ---------- Séries de valeur (courbe de l'onglet Placements) ----------

export type Range = '1S' | '1M' | '1A' | 'Max'
export const RANGES: Range[] = ['1S', '1M', '1A', 'Max']

const RANGE_CFG: Record<Range, { n: number; days: number; growth: number; vol: number; seed: number }> = {
  '1S': { n: 29, days: 7, growth: 0.993, vol: 0.004, seed: 11 },
  '1M': { n: 31, days: 30, growth: 1.024, vol: 0.006, seed: 23 },
  '1A': { n: 120, days: 365, growth: 1.118, vol: 0.011, seed: 37 },
  Max: { n: 180, days: 730, growth: 3.1, vol: 0.012, seed: 51 },
}

export interface SeriesPoint {
  date: Date
  v: number
}

const cache = new Map<string, SeriesPoint[]>()

/** Série déterministe qui se termine exactement sur `end` (pont brownien). */
export function makeSeries(range: Range, end: number, todayIn: Date): SeriesPoint[] {
  const today = startOfDay(todayIn)
  const key = `${range}|${Math.round(end * 100)}|${today.getTime()}`
  const hit = cache.get(key)
  if (hit) return hit
  const { n, days, growth, vol, seed } = RANGE_CFG[range]
  const gauss = gaussianSource(seed)
  const walk = [0]
  for (let i = 1; i < n; i++) walk.push(walk[i - 1] + gauss())
  const last = walk[n - 1]
  const start = end / growth
  const out: SeriesPoint[] = walk.map((w, i) => {
    const t = i / (n - 1)
    const bridge = w - t * last
    // L'écart-type du pont est ~ sqrt(n)/2 : on le ramène à `vol`.
    const noise = (vol * bridge) / Math.sqrt(n / 4)
    const trend = start * Math.pow(growth, t)
    return {
      date: addDays(today, -Math.round(days * (1 - t))),
      v: trend * Math.exp(noise * 3.2),
    }
  })
  out[n - 1].v = end
  cache.set(key, out)
  return out
}

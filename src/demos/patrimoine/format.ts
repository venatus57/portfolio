// Mise en forme « à la française » : espace fine insécable pour les milliers,
// virgule décimale, vrai signe moins.

const NNBSP = ' '
const MINUS = '−'

export const HIDDEN = '•••• €'

const MONTHS = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
]

function group(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP)
}

export function num(value: number, decimals: number): string {
  const fixed = Math.abs(value).toFixed(decimals)
  const negative = value < 0 && Number(fixed) !== 0
  const [whole, fraction] = fixed.split('.')
  return (negative ? MINUS : '') + group(whole) + (fraction ? ',' + fraction : '')
}

/** « 1 234,56 € » ou « 1 235 € ». */
export function eur(value: number, cents = true): string {
  return num(value, cents ? 2 : 0) + NNBSP + '€'
}

export function signedEur(value: number, cents = true): string {
  return (value > 0.0049 ? '+' : '') + eur(value, cents)
}

/** Fraction → « 2,4 % ». */
export function pct(fraction: number, decimals = 1): string {
  return num(fraction * 100, decimals) + NNBSP + '%'
}

export function signedPct(fraction: number, decimals = 1): string {
  return (fraction > 0.00004 ? '+' : '') + pct(fraction, decimals)
}

/** Nombre de parts : jusqu'à six décimales, sans zéros inutiles. */
export function qty(value: number): string {
  const [whole, fraction = ''] = value.toFixed(6).split('.')
  const trimmed = fraction.replace(/0+$/, '')
  return group(whole) + (trimmed ? ',' + trimmed : '')
}

export function parts(value: number): string {
  return `${qty(value)} part${value > 1 ? 's' : ''}`
}

/** « 5 déc. » */
export function dateShort(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** « 14 oct. 2026 » */
export function dateLong(d: Date): string {
  return `${dateShort(d)} ${d.getFullYear()}`
}

const DAY = 86_400_000

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, d.getDate())
}

/** Nombre de jours de `from` à `to` (positif si `to` est après). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY)
}

/** « aujourd'hui », « hier », « 12 nov. » */
export function dayLabel(date: Date, today: Date): string {
  const ago = daysBetween(date, today)
  if (ago === 0) return "aujourd'hui"
  if (ago === 1) return 'hier'
  return dateShort(date)
}

/** « aujourd'hui », « demain », « dans 18 jours » */
export function inDays(date: Date, today: Date): string {
  const d = daysBetween(today, date)
  if (d === 0) return "aujourd'hui"
  if (d === 1) return 'demain'
  return d > 0 ? `dans ${d} jours` : dayLabel(date, today)
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Projection des placements, comme dans l'app : une simulation Monte-Carlo
// (pas mensuels log-normaux, graine fixe) dont on garde trois scénarios par
// année — pessimiste (P10), médian (P50), optimiste (P90).
import { gaussianSource } from './random'

export const ANNUAL_RETURN = 0.07
export const VOLATILITY = 0.15
const RUNS = 800
const SEED = 42
const MAX_YEARS = 30
const MAX_MONTHS = MAX_YEARS * 12

export interface FanPoint {
  p10: number
  p50: number
  p90: number
}

// Les facteurs de croissance mensuels ne dépendent ni du versement ni de la
// durée : on les tire une seule fois, ce qui rend le curseur instantané.
let growth: Float64Array | null = null

function growthFactors(): Float64Array {
  if (growth) return growth
  const gauss = gaussianSource(SEED)
  const sigma = VOLATILITY / Math.sqrt(12)
  const mu = Math.log(1 + ANNUAL_RETURN) / 12 - (sigma * sigma) / 2
  const factors = new Float64Array(RUNS * MAX_MONTHS)
  for (let i = 0; i < factors.length; i++) factors[i] = Math.exp(mu + sigma * gauss())
  growth = factors
  return factors
}

function percentile(sorted: Float64Array, p: number): number {
  const index = p * (sorted.length - 1)
  const low = Math.floor(index)
  const high = Math.min(low + 1, sorted.length - 1)
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low)
}

/** Un point par année, de 0 (aujourd'hui) à `years`. */
export function monteCarlo(startValue: number, monthly: number, years: number): FanPoint[] {
  const factors = growthFactors()
  const months = Math.min(years, MAX_YEARS) * 12
  const byYear = Array.from({ length: months / 12 + 1 }, () => new Float64Array(RUNS))
  for (let run = 0; run < RUNS; run++) {
    let value = startValue
    byYear[0][run] = value
    const offset = run * MAX_MONTHS
    for (let m = 1; m <= months; m++) {
      value = value * factors[offset + m - 1] + monthly
      if (m % 12 === 0) byYear[m / 12][run] = value
    }
  }
  return byYear.map((values) => {
    values.sort()
    return { p10: percentile(values, 0.1), p50: percentile(values, 0.5), p90: percentile(values, 0.9) }
  })
}

const monthlyGrowth = Math.pow(1 + ANNUAL_RETURN, 1 / 12)

/** Trajectoire sans aléa, au rendement moyen : une valeur par année. */
export function centralPath(startValue: number, monthly: number, years: number): number[] {
  const path = [startValue]
  let value = startValue
  for (let m = 1; m <= years * 12; m++) {
    value = value * monthlyGrowth + monthly
    if (m % 12 === 0) path.push(value)
  }
  return path
}

/** Versement mensuel qu'il faudrait pour atteindre `target` en `years` ans. */
export function requiredMonthly(startValue: number, target: number, years: number): number {
  const months = years * 12
  const total = Math.pow(monthlyGrowth, months)
  const needed = ((target - startValue * total) * (monthlyGrowth - 1)) / (total - 1)
  return Math.max(0, needed)
}

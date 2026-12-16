// Calcul de la tenue du jour : version courte du principe de l'app.
// On passe en revue toutes les combinaisons du dressing, on écarte celles qui
// ne conviennent pas à la météo ou à l'occasion, puis on note les autres :
// chaleur (clo), protection, style (couleurs, formalité) et rotation.
import { COLORS, type ColorKey, type Item, type Occasion, type Weather } from './data'

export interface Outfit {
  key: string
  base: Item
  mid?: Item
  outer?: Item
  bottom: Item
  shoes?: Item
  accessories: Item[]
  clo: number
  target: number
  score: number
  reasons: string[]
  tips: string[]
}

interface Profile {
  target: number
  tol: number
  sport?: boolean
  indoor?: boolean
  comfy?: boolean
  dark?: boolean
}

const PROFILES: Record<Occasion, Profile> = {
  Travail: { target: 4, tol: 1.2 },
  Décontracté: { target: 2.5, tol: 1 },
  Sport: { target: 1, tol: 1, sport: true },
  Soirée: { target: 4, tol: 1.2, dark: true },
  Cérémonie: { target: 5, tol: 1 },
  Voyage: { target: 2.5, tol: 1.6, comfy: true },
  Maison: { target: 2, tol: 1.2, indoor: true, comfy: true },
}

/** Isolation des sous-vêtements et chaussettes, comptée dans toutes les tenues. */
const BASE_CLO = 0.1

export const fr2 = (v: number) => v.toFixed(2).replace('.', ',')
export const deg = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** Chaleur à viser, d'après la température ressentie. */
export function targetClo(apparent: number): number {
  return Math.min(2.4, Math.max(0.3, 1.45 - 0.055 * (apparent - 5)))
}

type PairKind = 'top-bottom' | 'outer-bottom' | 'other'

/** Accord de deux couleurs, de 0 (jure) à 1 (va très bien). */
export function pairScore(a: ColorKey, b: ColorKey, kind: PairKind = 'other'): number {
  const ca = COLORS[a]
  const cb = COLORS[b]
  const contrast = Math.abs(ca.light - cb.light)
  if (a === b) {
    if (kind === 'outer-bottom') return 0.95 // veste et pantalon assortis : un costume
    if (kind === 'top-bottom') return a === 'noir' ? 0.7 : 0.45
    return 0.8
  }
  if (ca.neutral && cb.neutral) {
    const blackNavy =
      (a === 'noir' && (b === 'marine' || b === 'denimBrut')) ||
      (b === 'noir' && (a === 'marine' || a === 'denimBrut'))
    if (blackNavy) return 0.55
    return Math.min(1, 0.8 + (contrast >= 0.3 ? 0.14 : contrast >= 0.15 ? 0.06 : -0.12))
  }
  if (ca.neutral !== cb.neutral) return ca.hue === cb.hue ? 0.95 : 0.88
  return ca.hue === cb.hue ? 0.8 : 0.3
}

function harmony(o: { base: Item; mid?: Item; outer?: Item; bottom: Item; shoes?: Item }): number {
  const top = o.mid ?? o.base
  const pairs: [number, number][] = [[pairScore(top.color, o.bottom.color, 'top-bottom'), 2]]
  if (o.mid) pairs.push([pairScore(o.base.color, o.mid.color), 0.6])
  if (o.outer) {
    pairs.push([pairScore(o.outer.color, top.color), 1.2])
    pairs.push([pairScore(o.outer.color, o.bottom.color, 'outer-bottom'), 1])
  }
  if (o.shoes) pairs.push([pairScore(o.shoes.color, o.bottom.color), 0.8])
  const sum = pairs.reduce((s, [v, w]) => s + v * w, 0)
  const weight = pairs.reduce((s, [, w]) => s + w, 0)
  return sum / weight
}

function rotation(items: Item[]): number {
  const fresh = items.map((i) => Math.min(1, (i.lastWorn ?? 60) / 30))
  return fresh.reduce((s, v) => s + v, 0) / fresh.length
}

function colorReason(visible: Item[]): string {
  const accents = visible.filter((i) => !COLORS[i.color].neutral)
  const blues = visible.filter((i) => COLORS[i.color].hue === 'bleu').length
  if (blues >= 3) return 'Camaïeu harmonieux'
  if (accents.length === 0) return 'Palette neutre, facile à porter'
  if (accents.length === 1) return `Une touche de ${low(COLORS[accents[0].color].fr)} sur une base neutre`
  return 'Couleurs accordées entre elles'
}

export function computeOutfits(items: Item[], weather: Weather, occasion: Occasion, max = 4): Outfit[] {
  const p = PROFILES[occasion]
  const ref = p.indoor ? 20 : (weather.atMin + weather.atMax) / 2
  const target = targetClo(ref) * (p.sport ? 0.6 : 1)
  const ready = items.filter((i) => i.status === 'dispo')

  const fits = (i: Item, extra = 0) => Math.abs(i.formality - p.target) <= p.tol + extra + 0.01
  const allowed = (i: Item) => {
    if (p.sport) return !!i.sport || i.kind === 'hoodie'
    if (i.sport) return !!p.comfy && i.kind === 'jogging'
    return true
  }

  const shortsBanned = weather.max < 18 || weather.atMin < 10
  const outerRequired = !p.indoor && ref <= (p.sport ? 8 : 12)
  const outerForbidden = !!p.indoor || ref >= 22
  const midForbidden = ref >= 22 || (!!p.sport && ref > 8)

  const bases = ready.filter((i) => i.layer === 'BASE' && allowed(i) && fits(i) && i.lastWorn !== 1)
  const mids = midForbidden ? [] : ready.filter((i) => i.layer === 'MID' && allowed(i) && fits(i, 0.3))
  const bottoms = ready.filter(
    (i) => i.layer === 'BOTTOM' && allowed(i) && fits(i) && !(i.kind === 'short' && shortsBanned),
  )
  let outers = outerForbidden ? [] : ready.filter((i) => i.layer === 'OUTER' && allowed(i) && fits(i, 0.5))
  const shoes = p.indoor ? [] : ready.filter((i) => i.layer === 'FEET' && allowed(i) && fits(i, 0.5))

  const heavyRain = !p.indoor && weather.rain >= 60
  const hasRainJacket = outers.some((o) => o.waterproof)
  if (heavyRain && hasRainJacket) outers = outers.filter((o) => o.waterproof)

  const scored: Outfit[] = []
  const midOptions: (Item | undefined)[] = [undefined, ...mids]
  const outerOptions: (Item | undefined)[] = outerRequired && outers.length ? outers : [undefined, ...outers]
  const shoeOptions: (Item | undefined)[] = shoes.length ? shoes : [undefined]

  for (const base of bases)
    for (const mid of midOptions)
      for (const outer of outerOptions)
        for (const bottom of bottoms)
          for (const shoe of shoeOptions) {
            const pieces = [base, mid, outer, bottom, shoe].filter((x): x is Item => !!x)
            const clo = BASE_CLO + pieces.reduce((s, i) => s + i.clo, 0)
            const thermal = 1 - Math.min(1, Math.abs(clo - target) / 0.7)

            let protection = 1
            if (!p.indoor && weather.rain >= 30) {
              const jacket = outer ? (outer.waterproof ? 1 : 0.45) : 0.2
              const feet = !shoe ? 0.5 : shoe.waterproof ? 1 : shoe.color === 'blanc' ? 0.3 : 0.7
              protection = jacket * 0.6 + feet * 0.4
            } else if (!p.indoor && ref <= 6 && shoe) {
              protection = 0.55 + shoe.warmth * 0.1
            }

            const formality =
              1 - pieces.reduce((s, i) => s + Math.abs(i.formality - p.target), 0) / pieces.length / 2
            const style = 0.55 * harmony({ base, mid, outer, bottom, shoes: shoe }) + 0.45 * formality

            let bonus = 0.5
            if (p.dark) {
              const darkness = 1 - pieces.reduce((s, i) => s + COLORS[i.color].light, 0) / pieces.length
              bonus = darkness
            }
            if (p.comfy) {
              const soft = pieces.filter((i) => i.kind === 'hoodie' || i.kind === 'jogging' || i.kind === 'baskets').length
              bonus = Math.min(1, 0.3 + soft * 0.3)
            }

            const score =
              0.35 * thermal + 0.2 * protection + 0.3 * style + 0.1 * rotation(pieces) + 0.12 * bonus

            scored.push({
              key: pieces.map((i) => i.id).join('+'),
              base,
              mid,
              outer,
              bottom,
              shoes: shoe,
              accessories: [],
              clo,
              target,
              score,
              reasons: [],
              tips: [],
            })
          }

  scored.sort((a, b) => b.score - a.score)

  // On garde des tenues vraiment différentes les unes des autres.
  const picked: Outfit[] = []
  for (const o of scored) {
    const ids = new Set(o.key.split('+'))
    const distinct = picked.every((q) => {
      const shared = q.key.split('+').filter((id) => ids.has(id)).length
      return Math.max(ids.size, q.key.split('+').length) - shared >= 2
    })
    if (distinct) picked.push(o)
    if (picked.length >= max) break
  }

  return picked.map((o) => finish(o, ready, weather, p, ref, heavyRain))
}

function finish(o: Outfit, ready: Item[], w: Weather, p: Profile, ref: number, heavyRain: boolean): Outfit {
  const reasons: string[] = []
  const tips: string[] = []
  const accessories: Item[] = []
  const find = (kind: Item['kind']) => ready.find((i) => i.kind === kind)
  const visible = [o.outer, o.mid ?? o.base, o.bottom, o.shoes].filter((x): x is Item => !!x)
  let clo = o.clo

  if (p.indoor) {
    reasons.push('À la maison : tenue confortable, pensée pour 20° à l’intérieur')
  } else if (heavyRain && o.outer?.waterproof) {
    reasons.push(
      `${deg(w.apparent)} ressentis, pluie ${w.rain} % : ${low(o.outer.type)} imperméable${
        o.shoes?.kind === 'boots' ? ' et boots' : ''
      }`,
    )
  } else if (heavyRain) {
    reasons.push(`Pluie ${w.rain} % : aucune veste imperméable disponible pour cette occasion`)
    tips.push('Prends un parapluie')
  } else if (w.atMin <= 5) {
    reasons.push(
      `${deg(w.atMin)} ressentis ce matin : ${o.outer ? low(o.outer.type) + ' chaud' : 'couches chaudes'}${
        o.mid ? ` sur ${low(o.mid.type)}` : ''
      }`,
    )
  } else if (ref >= 22) {
    reasons.push(`${deg(w.atMax)} ressentis cet après-midi : tenue légère, rien de trop`)
  } else {
    reasons.push(
      `${deg(w.apparent)} ressentis : ${o.outer ? 'une veste légère suffit' : 'pas besoin de veste'}`,
    )
  }

  if (!p.indoor && o.mid && o.outer && w.atMax - w.atMin >= 5) {
    reasons.push(
      `Superpose : ${deg(w.atMin)} → ${deg(w.atMax)}, ${low(o.mid.type)} sous ton ${low(o.outer.type)}, facile à enlever`,
    )
  }

  reasons.push(colorReason(visible))

  const forgotten = visible
    .filter((i) => (i.lastWorn ?? 0) >= 21)
    .sort((a, b) => (b.lastWorn ?? 0) - (a.lastWorn ?? 0))[0]
  if (forgotten) reasons.push(`Pas porté depuis ${forgotten.lastWorn} jours : ${low(forgotten.name)}`)

  if (!p.indoor) {
    if (!heavyRain && w.rain >= 30) tips.push('Parapluie, au cas où')
    if (w.atMin <= 7 && !p.sport) {
      const scarf = find('echarpe')
      const beanie = w.atMin <= 5 ? find('bonnet') : undefined
      if (beanie) accessories.push(beanie)
      if (scarf) accessories.push(scarf)
      if (beanie && scarf) tips.push('Bonnet et écharpe')
      else if (scarf) tips.push('Écharpe')
    } else if (w.atMin <= 5 && p.sport) {
      const beanie = find('bonnet')
      if (beanie) accessories.push(beanie)
    }
    if (w.atMin <= 2) tips.push('Gants')
    if (w.uv >= 3) {
      const shades = find('lunettes')
      if (shades) accessories.push(shades)
      tips.push('Lunettes de soleil conseillées')
    }
    if (ref >= 24) tips.push('Chaleur : lin et coton')
  }

  clo += accessories.reduce((s, i) => s + i.clo, 0)
  if (!p.indoor && clo < o.target - 0.2) tips.push('Prends une couche de plus si tu as froid')

  return { ...o, clo, accessories, reasons: reasons.slice(0, 4), tips }
}

/** Pièces d'une tenue, dans l'ordre d'affichage. */
export function outfitPieces(o: Outfit): Item[] {
  return [o.outer, o.mid, o.base, o.bottom, o.shoes, ...o.accessories].filter((x): x is Item => !!x)
}

/** Part des paires haut/bas du dressing qui vont bien ensemble. */
export function pairShare(items: Item[]): number {
  const owned = items.filter((i) => i.status === 'dispo' || i.status === 'lavage')
  const tops = owned.filter((i) => i.layer === 'BASE' || i.layer === 'MID')
  const bottoms = owned.filter((i) => i.layer === 'BOTTOM')
  let good = 0
  let all = 0
  for (const t of tops)
    for (const b of bottoms) {
      all++
      if (pairScore(t.color, b.color, 'top-bottom') >= 0.8) good++
    }
  return all ? good / all : 0
}

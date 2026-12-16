import type { ExerciseId } from './mannequin'

/** Règles du jeu : XP, rangs, attributs, récompenses. Tout est fictif. */

export type AttrKey = 'force' | 'endurance' | 'agilite' | 'vitalite' | 'perception'
export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S'
export type QuestRank = 'E' | 'D' | 'C'
export type QuestKind = 'daily' | 'urgent' | 'dungeon'

export const ATTRS: { key: AttrKey; short: string; label: string; color: string }[] = [
  { key: 'force', short: 'FOR', label: 'Force', color: '#FF8A4C' },
  { key: 'endurance', short: 'END', label: 'Endurance', color: '#3DDC97' },
  { key: 'agilite', short: 'AGI', label: 'Agilité', color: '#8FDBFF' },
  { key: 'vitalite', short: 'VIT', label: 'Vitalité', color: '#FFC94A' },
  { key: 'perception', short: 'PER', label: 'Perception', color: '#8B6CFF' },
]

export const EXERCISES: Record<
  ExerciseId,
  { name: string; xp: number; weights: Partial<Record<AttrKey, number>>; cue: string }
> = {
  pompes: {
    name: 'Pompes',
    xp: 1.2,
    weights: { force: 0.7, endurance: 0.2, agilite: 0.1 },
    cue: 'Corps gainé des épaules aux talons, mains sous les épaules. Poitrine au ras du sol.',
  },
  squats: {
    name: 'Squats',
    xp: 0.9,
    weights: { force: 0.6, endurance: 0.25, agilite: 0.15 },
    cue: 'Cuisses parallèles au sol, talons ancrés, buste fier. Genoux vers l’extérieur.',
  },
  jumping_jacks: {
    name: 'Jumping jacks',
    xp: 0.35,
    weights: { agilite: 0.45, endurance: 0.55 },
    cue: 'Réception sur l’avant du pied, bras tendus au-dessus de la tête. Rythme régulier.',
  },
}

export const RANK_COLORS: Record<Rank, string> = {
  E: '#8FA3BF',
  D: '#3DDC97',
  C: '#3FB8FF',
  B: '#8B6CFF',
  A: '#FF9F43',
  S: '#FFC94A',
}

const RANK_FLOORS: [Rank, number][] = [
  ['S', 70],
  ['A', 50],
  ['B', 35],
  ['C', 20],
  ['D', 10],
  ['E', 1],
]

export const RANK_MULT: Record<QuestRank, number> = { E: 1, D: 1.15, C: 1.35 }

export const xpToNext = (level: number) => Math.floor(50 * Math.pow(level, 1.3))
export const rankOf = (level: number): Rank => (RANK_FLOORS.find(([, min]) => level >= min) ?? (['E', 1] as [Rank, number]))[0]

export function titleOf(rank: Rank): string {
  if (rank === 'E') return 'Chasseur éveillé'
  if (rank === 'D') return 'Chasseur aguerri'
  return 'Chasseur d’élite'
}

export const streakMult = (streak: number) => 1 + Math.min(0.5, streak * 0.02)

export type Attrs = Record<AttrKey, number>

export interface Hunter {
  level: number
  xp: number
  attrs: Attrs
  points: number
  streak: number
}

export const sumAttrs = (a: Attrs) => ATTRS.reduce((s, { key }) => s + a[key], 0)
export const power = (h: Hunter) => Math.round(h.level * 10 + sumAttrs(h.attrs) * 2.5)

/** Gain d'attributs pour `qty` répétitions : xp × quantité / 25, réparti selon les poids. */
export function attrGain(ex: ExerciseId, qty: number): Partial<Attrs> {
  const def = EXERCISES[ex]
  const total = (def.xp * qty) / 25
  const out: Partial<Attrs> = {}
  for (const [k, w] of Object.entries(def.weights) as [AttrKey, number][]) out[k] = total * w
  return out
}

/** Ajoute de l'XP et passe les niveaux nécessaires (3 points d'attribut chacun). */
export function addXp(h: Hunter, amount: number): { hunter: Hunter; levels: number } {
  let { level, xp, points } = h
  xp += amount
  let levels = 0
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level)
    level += 1
    points += 3
    levels += 1
  }
  return { hunter: { ...h, level, xp, points }, levels }
}

export interface Objective {
  ex: ExerciseId
  target: number
  done: number
}

export interface Quest {
  id: string
  kind: QuestKind
  title: string
  desc: string
  rank: QuestRank
  objectives: Objective[]
  completed: boolean
}

export const KIND_LABEL: Record<QuestKind, string> = {
  daily: 'Quête quotidienne',
  urgent: 'Quête urgente',
  dungeon: 'Donjon',
}
export const KIND_COLOR: Record<QuestKind, string> = {
  daily: '#3FB8FF',
  urgent: '#FFC94A',
  dungeon: '#8B6CFF',
}

/** Récompense de quête : round(Σxp × 0,3 × multiplicateur de rang). */
export function questReward(q: Quest): number {
  const sum = q.objectives.reduce((s, o) => s + EXERCISES[o.ex].xp * o.target, 0)
  return Math.round(sum * 0.3 * RANK_MULT[q.rank])
}

export const START_HUNTER: Hunter = {
  level: 4,
  xp: 250,
  attrs: { force: 14.2, endurance: 12.6, agilite: 11.4, vitalite: 10, perception: 8.8 },
  points: 0,
  streak: 7,
}

export const START_QUESTS: Quest[] = [
  {
    id: 'q-daily',
    kind: 'daily',
    title: 'Entraînement du jour',
    desc: 'Le Système exige ta discipline quotidienne. Aucune excuse n’est enregistrée.',
    rank: 'E',
    completed: false,
    objectives: [
      { ex: 'pompes', target: 20, done: 12 },
      { ex: 'squats', target: 30, done: 0 },
      { ex: 'jumping_jacks', target: 40, done: 0 },
    ],
  },
  {
    id: 'q-urgent',
    kind: 'urgent',
    title: 'Épreuve du seuil',
    desc: 'Une faille s’est ouverte près de chez toi. Prouve que tes jambes tiennent la cadence.',
    rank: 'D',
    completed: false,
    objectives: [
      { ex: 'squats', target: 60, done: 0 },
      { ex: 'pompes', target: 30, done: 0 },
    ],
  },
  {
    id: 'q-dungeon',
    kind: 'dungeon',
    title: 'Donjon des marches grises',
    desc: 'Trois salles, trois gardiens. Le donjon se referme à minuit.',
    rank: 'C',
    completed: false,
    objectives: [
      { ex: 'jumping_jacks', target: 100, done: 0 },
      { ex: 'squats', target: 50, done: 0 },
      { ex: 'pompes', target: 40, done: 0 },
    ],
  },
]

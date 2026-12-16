/**
 * Mannequin holographique : squelette de 1,75 m, postures clés, cinématique
 * inverse à deux os, interpolation cyclique lisse et dessin sur un canvas 2D.
 *
 * Repère : X = gauche du personnage, Y = haut, Z = devant lui. Mètres, degrés.
 * Aucune dépendance : ce fichier tourne aussi sous Node pour les contrôles.
 */

export type V3 = [number, number, number]
type M3 = [number, number, number, number, number, number, number, number, number]

const RAD = Math.PI / 180

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scl = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: V3) => Math.hypot(a[0], a[1], a[2])
const dist = (a: V3, b: V3) => len(sub(a, b))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
function norm(a: V3, fallback: V3 = [0, 1, 0]): V3 {
  const l = len(a)
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : fallback
}

function rotX(deg: number): M3 {
  const c = Math.cos(deg * RAD)
  const s = Math.sin(deg * RAD)
  return [1, 0, 0, 0, c, -s, 0, s, c]
}
function rotY(deg: number): M3 {
  const c = Math.cos(deg * RAD)
  const s = Math.sin(deg * RAD)
  return [c, 0, s, 0, 1, 0, -s, 0, c]
}
function mul(a: M3, b: M3): M3 {
  const o = [0, 0, 0, 0, 0, 0, 0, 0, 0] as M3
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
  return o
}
const ap = (m: M3, p: V3): V3 => [
  m[0] * p[0] + m[1] * p[1] + m[2] * p[2],
  m[3] * p[0] + m[4] * p[1] + m[5] * p[2],
  m[6] * p[0] + m[7] * p[1] + m[8] * p[2],
]

/** Cinématique inverse à deux os : place l'articulation du milieu du côté du pôle. */
function ik(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3; stretch: number } {
  const to = sub(target, root)
  const wanted = len(to)
  const d = Math.min((l1 + l2) * 0.9995, Math.max(Math.abs(l1 - l2) + 1e-4, wanted))
  const dir = norm(to, [0, -1, 0])
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
  let side = sub(pole, scl(dir, dot(pole, dir)))
  if (len(side) < 1e-6) {
    const alt: V3 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]
    side = sub(alt, scl(dir, dot(alt, dir)))
  }
  side = norm(side)
  return { mid: add(add(root, scl(dir, a)), scl(side, h)), end: add(root, scl(dir, d)), stretch: Math.max(0, wanted - l1 - l2) }
}

// ---------------------------------------------------------------------------
// Corps
// ---------------------------------------------------------------------------

export const BODY = {
  hipHeight: 0.93,
  lumbar: 0.2,
  thorax: 0.3,
  neck: 0.06,
  headOffset: 0.15,
  headR: 0.105,
  shoulderHalf: 0.19,
  shoulderDrop: 0.02,
  hipHalf: 0.09,
  waistHalf: 0.13,
  upperArm: 0.31,
  forearm: 0.26,
  hand: 0.17,
  thigh: 0.43,
  shank: 0.43,
  ankleH: 0.07,
  ankleToBall: 0.14,
  ballToToe: 0.06,
  ankleToHeel: 0.06,
  wristH: 0.035,
} as const

const TRUNK = BODY.lumbar + BODY.thorax - BODY.shoulderDrop
const STAND_Y = 0.915

/** Indices des articulations (3 nombres chacune). */
export const J = {
  pelvis: 0, waist: 1, chest: 2, neck: 3, head: 4, face: 5,
  shL: 6, elL: 7, wrL: 8, haL: 9,
  shR: 10, elR: 11, wrR: 12, haR: 13,
  hipL: 14, knL: 15, anL: 16, fbL: 17, toL: 18, heL: 19,
  hipR: 20, knR: 21, anR: 22, fbR: 23, toR: 24, heR: 25,
  waistL: 26, waistR: 27, baL: 28, baR: 29,
} as const
export const JOINTS = 30

type Hand = { at: V3 } | { palm: [number, number]; yaw?: number }
type Foot =
  | { flat: [number, number]; yaw?: number }
  | { toes: [number, number]; lift: number; yaw?: number }
  | { ankle: V3; pitch?: number; yaw?: number }

interface Pose {
  pelvis: V3
  /** Bascule du bassin vers l'avant (90 = à plat ventre). */
  lean?: number
  /** Flexion du buste par rapport au bassin. */
  spine?: number
  /** Flexion de la tête, positive = menton vers la poitrine. */
  head?: number
  handL?: Hand
  handR?: Hand
  elbowL?: V3
  elbowR?: V3
  footL: Foot
  footR: Foot
  kneeL?: V3
  kneeR?: V3
}

interface Frames { pelvisM: M3; midM: M3; chestM: M3; waist: V3; chest: V3 }

function frames(pelvis: V3, lean: number, spine: number): Frames {
  const pelvisM = rotX(lean)
  const midM = mul(pelvisM, rotX(spine * 0.4))
  const chestM = mul(pelvisM, rotX(spine))
  const waist = add(pelvis, ap(midM, [0, BODY.lumbar, 0]))
  const chest = add(waist, ap(chestM, [0, BODY.thorax, 0]))
  return { pelvisM, midM, chestM, waist, chest }
}
const shoulderOf = (f: Frames, s: number) => add(f.chest, ap(f.chestM, [s * BODY.shoulderHalf, -BODY.shoulderDrop, 0]))
const hipOf = (f: Frames, pelvis: V3, s: number) => add(pelvis, ap(f.pelvisM, [s * BODY.hipHalf, 0, 0]))

function footAxes(pitch: number, yaw: number) {
  const fwd = ap(rotY(yaw), [0, 0, 1])
  const c = Math.cos(pitch * RAD)
  const s = Math.sin(pitch * RAD)
  return { fwd, ef: add(scl(fwd, c), [0, -s, 0]), eu: add(scl(fwd, s), [0, c, 0]) }
}
function ankleFromBall(ball: V3, pitch: number, yaw: number): V3 {
  const { ef, eu } = footAxes(pitch, yaw)
  return add(add(ball, scl(ef, -BODY.ankleToBall)), scl(eu, BODY.ankleH))
}

// Posture « canonique » : un tableau de nombres, interpolable canal par canal.
// 0-2 bassin, 3 bascule, 4 buste, 5 tête
// mains : 6 + i*9 → poignet(3), direction(3), poids dir, libre, portée
// coudes : 24 + i*3 ; pieds : 30 + i*7 → avant-pied(3), tangage, lacet, appui, portée
// genoux : 44 + i*3
const CANON = 50
const HAND = (i: number) => 6 + i * 9
const ELBOW = (i: number) => 24 + i * 3
const FOOT = (i: number) => 30 + i * 7
const KNEE = (i: number) => 44 + i * 3
const v3at = (a: ArrayLike<number>, o: number): V3 => [a[o], a[o + 1], a[o + 2]]

function toCanon(p: Pose): number[] {
  const lean = p.lean ?? 0
  const spine = p.spine ?? 0
  const f = frames(p.pelvis, lean, spine)
  const out: number[] = [...p.pelvis, lean, spine, p.head ?? 0]
  ;([p.handL, p.handR] as (Hand | undefined)[]).forEach((h, i) => {
    const side = i === 0 ? 1 : -1
    const sh = shoulderOf(f, side)
    let wrist: V3
    let dir: V3 = [0, -1, 0]
    let w = 0
    let free = 1
    if (!h) wrist = add(f.chest, ap(f.chestM, [side * 0.23, -0.56, 0.08]))
    else if ('palm' in h) {
      wrist = [h.palm[0], BODY.wristH, h.palm[1]]
      dir = ap(rotY(h.yaw ?? 0), [0, 0, 1])
      w = 1
      free = 0
    } else wrist = h.at
    out.push(...wrist, ...dir, w, free, dist(wrist, sh))
  })
  const elbows: V3[] = [p.elbowL ?? [0.25, -0.1, -1], p.elbowR ?? [-0.25, -0.1, -1]]
  elbows.forEach((e) => out.push(...e))
  ;[p.footL, p.footR].forEach((ft, i) => {
    const hip = hipOf(f, p.pelvis, i === 0 ? 1 : -1)
    if ('flat' in ft) {
      const yaw = ft.yaw ?? 0
      const ball = add([ft.flat[0], 0, ft.flat[1]], scl(ap(rotY(yaw), [0, 0, 1]), BODY.ankleToBall))
      out.push(...ball, 0, yaw, 1, dist(ankleFromBall(ball, 0, yaw), hip))
    } else if ('toes' in ft) {
      const yaw = ft.yaw ?? 0
      const ball: V3 = [ft.toes[0], 0, ft.toes[1]]
      out.push(...ball, ft.lift, yaw, 1, dist(ankleFromBall(ball, ft.lift, yaw), hip))
    } else {
      const pitch = ft.pitch ?? 0
      const yaw = ft.yaw ?? 0
      const { ef, eu } = footAxes(pitch, yaw)
      const ball = add(add(ft.ankle, scl(ef, BODY.ankleToBall)), scl(eu, -BODY.ankleH))
      out.push(...ball, pitch, yaw, 0, dist(ft.ankle, hip))
    }
  })
  const knees: V3[] = [p.kneeL ?? [0.12, 0, 1], p.kneeR ?? [-0.12, 0, 1]]
  knees.forEach((k) => out.push(...k))
  return out
}

/** Un membre libre se balance autour de son articulation : la corde devient un arc. */
function swing(root: V3, target: V3, ext: number, weight: number): V3 {
  if (weight <= 0) return target
  const d = dist(target, root)
  if (d < 1e-6) return target
  return add(root, scl(sub(target, root), mix(d, ext, weight) / d))
}

export interface Solved { joints: Float64Array; stretch: number }

export function solve(c: ArrayLike<number>): Solved {
  const pelvis = v3at(c, 0)
  const f = frames(pelvis, c[3], c[4])
  const out = new Float64Array(JOINTS * 3)
  const put = (i: number, p: V3) => {
    out[i * 3] = p[0]
    out[i * 3 + 1] = p[1]
    out[i * 3 + 2] = p[2]
  }
  put(J.pelvis, pelvis)
  put(J.waist, f.waist)
  put(J.chest, f.chest)
  put(J.waistL, add(f.waist, ap(f.midM, [BODY.waistHalf, 0, 0])))
  put(J.waistR, add(f.waist, ap(f.midM, [-BODY.waistHalf, 0, 0])))
  const headM = mul(f.chestM, rotX(c[5]))
  const neck = add(f.chest, ap(f.chestM, [0, BODY.neck, 0]))
  const head = add(neck, ap(headM, [0, BODY.headOffset, 0]))
  put(J.neck, neck)
  put(J.head, head)
  put(J.face, add(head, ap(headM, [0, 0.01, BODY.headR])))
  let stretch = 0

  for (const i of [0, 1]) {
    const side = i === 0 ? 1 : -1
    // Bras
    const h = HAND(i)
    const shoulder = shoulderOf(f, side)
    const target = swing(shoulder, v3at(c, h), c[h + 8], c[h + 7])
    const arm = ik(shoulder, target, BODY.upperArm, BODY.forearm, ap(f.chestM, v3at(c, ELBOW(i))))
    const fore = norm(sub(arm.end, arm.mid))
    const fingers = norm(mix3(fore, v3at(c, h + 3), c[h + 6]), fore)
    const ab = i === 0 ? J.shL : J.shR
    put(ab, shoulder)
    put(ab + 1, arm.mid)
    put(ab + 2, arm.end)
    put(ab + 3, add(arm.end, scl(fingers, BODY.hand)))
    stretch = Math.max(stretch, arm.stretch)

    // Jambe
    const o = FOOT(i)
    const hip = hipOf(f, pelvis, side)
    const ball0 = v3at(c, o)
    const pitch = c[o + 3]
    const yaw = c[o + 4]
    const plant = c[o + 5]
    const { fwd, ef, eu } = footAxes(pitch, yaw)
    const wanted = ankleFromBall(ball0, pitch, yaw)
    const leg = ik(hip, swing(hip, wanted, c[o + 6], 1 - plant), BODY.thigh, BODY.shank, ap(f.pelvisM, v3at(c, KNEE(i))))
    const ball = add(ball0, sub(leg.end, wanted))
    const toeDir = norm(mix3(ef, fwd, plant), fwd)
    const soleUp = norm(mix3(eu, [0, 1, 0], plant), eu)
    const fb = add(ball, scl(soleUp, 0.032))
    const lb = i === 0 ? J.hipL : J.hipR
    put(lb, hip)
    put(lb + 1, leg.mid)
    put(lb + 2, leg.end)
    put(lb + 3, fb)
    put(lb + 4, add(add(fb, scl(toeDir, BODY.ballToToe)), scl(soleUp, -0.008)))
    put(lb + 5, add(add(ball, scl(ef, -(BODY.ankleToBall + BODY.ankleToHeel))), scl(eu, 0.036)))
    put(i === 0 ? J.baL : J.baR, ball)
    stretch = Math.max(stretch, leg.stretch)
  }
  return { joints: out, stretch }
}

// ---------------------------------------------------------------------------
// Exercices
// ---------------------------------------------------------------------------

export type ExerciseId = 'pompes' | 'squats' | 'jumping_jacks'

/** Bits des groupes musculaires mis en avant. */
const F = { thorax: 1, abdomen: 2, pelvis: 4, shoulders: 8, upperArms: 16, forearms: 32, thighs: 64, shanks: 128 }

interface Exercise {
  period: number
  camera: { yaw: number; pitch: number }
  focus: number
  phases: { from: number; label: string }[]
  keys: { t: number; pose: Pose }[]
}

function bodyPoints(pelvis: V3, lean: number, spine: number) {
  const f = frames(pelvis, lean, spine)
  return { shL: shoulderOf(f, 1), shR: shoulderOf(f, -1) }
}

/** Corps gainé sur la pointe des pieds : bassin et bascule pour aligner chevilles, hanches et épaules. */
function plank(toesZ: number, shoulderY: number, lift = 65) {
  const r = lift * RAD
  const ankleZ = toesZ - BODY.ankleToBall * Math.cos(r) + BODY.ankleH * Math.sin(r)
  const ankleY = BODY.ankleToBall * Math.sin(r) + BODY.ankleH * Math.cos(r)
  const legLen = 0.857
  const total = legLen + TRUNK
  const alpha = Math.asin(Math.max(-1, Math.min(1, (shoulderY - ankleY) / total)))
  return {
    pelvis: [0, ankleY + legLen * Math.sin(alpha), ankleZ + legLen * Math.cos(alpha)] as V3,
    lean: 90 - alpha / RAD,
    shoulderZ: ankleZ + total * Math.cos(alpha),
  }
}

function squats(): Exercise {
  const stance = {
    footL: { flat: [0.2, 0], yaw: 14 } as Foot,
    footR: { flat: [-0.2, 0], yaw: -14 } as Foot,
    kneeL: [0.38, 0, 1] as V3,
    kneeR: [-0.38, 0, 1] as V3,
  }
  const high: Pose = { ...stance, pelvis: [0, STAND_Y, 0], lean: 2 }
  const lowPelvis: V3 = [0, 0.43, -0.21]
  const p = bodyPoints(lowPelvis, 40, -8)
  const low: Pose = {
    ...stance,
    pelvis: lowPelvis,
    lean: 40,
    spine: -8,
    head: -30,
    handL: { at: [p.shL[0] - 0.03, p.shL[1] + 0.03, p.shL[2] + 0.53] },
    handR: { at: [p.shR[0] + 0.03, p.shR[1] + 0.03, p.shR[2] + 0.53] },
  }
  return {
    period: 3,
    camera: { yaw: -62, pitch: 8 },
    focus: F.thighs | F.pelvis,
    phases: [{ from: 0, label: 'Descente' }, { from: 0.5, label: 'Remontée' }],
    keys: [
      { t: 0, pose: high },
      { t: 0.42, pose: low },
      { t: 0.5, pose: low },
      { t: 0.9, pose: high },
    ],
  }
}

function pompes(): Exercise {
  const toesZ = -0.66
  const top = plank(toesZ, 0.547)
  const bottom = plank(toesZ, 0.18)
  const handZ = top.shoulderZ - 0.13
  const base = {
    footL: { toes: [0.1, toesZ], lift: 65 } as Foot,
    footR: { toes: [-0.1, toesZ], lift: 65 } as Foot,
    handL: { palm: [0.38, handZ], yaw: 8 } as Hand,
    handR: { palm: [-0.38, handZ], yaw: -8 } as Hand,
    elbowL: [0.7, -0.7, -0.25] as V3,
    elbowR: [-0.7, -0.7, -0.25] as V3,
  }
  const up: Pose = { ...base, pelvis: top.pelvis, lean: top.lean, head: -22 }
  const down: Pose = { ...base, pelvis: bottom.pelvis, lean: bottom.lean, head: -30 }
  return {
    period: 2.6,
    camera: { yaw: -68, pitch: 9 },
    focus: F.thorax | F.upperArms | F.shoulders,
    phases: [{ from: 0, label: 'Descente' }, { from: 0.5, label: 'Poussée' }],
    keys: [
      { t: 0, pose: up },
      { t: 0.44, pose: down },
      { t: 0.52, pose: down },
      { t: 0.92, pose: up },
    ],
  }
}

function jumpingJacks(): Exercise {
  const narrow = 0.09
  const wide = 0.42
  const wideYaw = 16
  const feet = (x: number, yaw: number, lift: number): { footL: Foot; footR: Foot } => {
    if (lift === 0) return { footL: { flat: [x, 0], yaw }, footR: { flat: [-x, 0], yaw: -yaw } }
    // Le talon se lève autour de l'avant-pied, qui ne bouge pas.
    const bx = x + BODY.ankleToBall * Math.sin(yaw * RAD)
    const bz = BODY.ankleToBall * Math.cos(yaw * RAD)
    return { footL: { toes: [bx, bz], lift, yaw }, footR: { toes: [-bx, bz], lift, yaw: -yaw } }
  }
  const arms = (y: number, angle: number): { handL: Hand; handR: Hand } => {
    const x = BODY.shoulderHalf + 0.56 * Math.sin(angle * RAD)
    const hy = y + TRUNK - 0.56 * Math.cos(angle * RAD)
    return { handL: { at: [x, hy, 0.04] }, handR: { at: [-x, hy, 0.04] } }
  }
  const ground = (y: number, x: number, yaw: number, lift: number, angle: number): Pose => ({
    pelvis: [0, y, 0],
    ...feet(x, yaw, lift),
    ...arms(y, angle),
  })
  const air: Pose = {
    pelvis: [0, 1.03, 0],
    footL: { ankle: [0.26, 0.2, 0], pitch: 30, yaw: 8 },
    footR: { ankle: [-0.26, 0.2, 0], pitch: 30, yaw: -8 },
    ...arms(1.03, 95),
  }
  return {
    period: 1.2,
    camera: { yaw: 24, pitch: 7 },
    focus: F.shoulders | F.shanks | F.thighs,
    phases: [{ from: 0, label: 'Ouverture' }, { from: 0.5, label: 'Fermeture' }],
    keys: [
      { t: 0, pose: ground(0.85, narrow, 0, 0, 8) },
      { t: 0.08, pose: ground(0.93, narrow, 0, 45, 40) },
      { t: 0.21, pose: air },
      { t: 0.34, pose: ground(0.9, wide, wideYaw, 30, 150) },
      { t: 0.5, pose: ground(0.8, wide, wideYaw, 0, 172) },
      { t: 0.58, pose: ground(0.9, wide, wideYaw, 45, 150) },
      { t: 0.71, pose: air },
      { t: 0.84, pose: ground(0.92, narrow, 0, 30, 40) },
    ],
  }
}

// ---------------------------------------------------------------------------
// Interpolation cyclique (Hermite monotone) et cuisson
// ---------------------------------------------------------------------------

export interface Baked {
  period: number
  frameCount: number
  /** frameCount × JOINTS × 3 */
  frames: Float64Array
  camera: { yaw: number; pitch: number }
  focus: number
  phases: { from: number; label: string }[]
  center: V3
  /** Plus grand écart entre une cible et la portée d'un membre (m). */
  maxStretch: number
}

function sampler(ex: Exercise) {
  const keys = [...ex.keys].sort((a, b) => a.t - b.t)
  const n = keys.length
  const times = keys.map((k) => k.t)
  const values = keys.map((k) => toCanon(k.pose))
  const span = (i: number) => ((i + 1) % n === 0 ? times[0] + 1 - times[i] : times[i + 1] - times[i])
  const tangents = values.map(() => new Array<number>(CANON).fill(0))
  for (let i = 0; i < n; i++) {
    const prev = (i - 1 + n) % n
    const next = (i + 1) % n
    const hp = span(prev)
    const hn = span(i)
    for (let c = 0; c < CANON; c++) {
      const dp = (values[i][c] - values[prev][c]) / hp
      const dn = (values[next][c] - values[i][c]) / hn
      if (dp * dn <= 0) continue // extrême ou palier : vitesse nulle
      const w1 = 2 * hn + hp
      const w2 = hn + 2 * hp
      tangents[i][c] = (w1 + w2) / (w1 / dp + w2 / dn)
    }
  }
  return (phase: number): number[] => {
    const x = ((phase % 1) + 1) % 1
    let i = n - 1
    for (let k = 0; k < n; k++) if (x >= times[k]) i = k
    const next = (i + 1) % n
    const h = span(i)
    const xx = x < times[i] ? x + 1 : x
    const u = h > 1e-9 ? (xx - times[i]) / h : 0
    const u2 = u * u
    const u3 = u2 * u
    const h00 = 2 * u3 - 3 * u2 + 1
    const h10 = u3 - 2 * u2 + u
    const h01 = -2 * u3 + 3 * u2
    const h11 = u3 - u2
    const out = new Array<number>(CANON)
    for (let c = 0; c < CANON; c++)
      out[c] = h00 * values[i][c] + h10 * h * tangents[i][c] + h01 * values[next][c] + h11 * h * tangents[next][c]
    return out
  }
}

const DEFS: Record<ExerciseId, () => Exercise> = { pompes, squats, jumping_jacks: jumpingJacks }
const cache = new Map<ExerciseId, Baked>()

export function bake(id: ExerciseId, frameCount = 120): Baked {
  const hit = cache.get(id)
  if (hit) return hit
  const ex = DEFS[id]()
  const sample = sampler(ex)
  const stride = JOINTS * 3
  const out = new Float64Array(frameCount * stride)
  let sx = 0
  let sz = 0
  let maxStretch = 0
  for (let f = 0; f < frameCount; f++) {
    const { joints, stretch } = solve(sample(f / frameCount))
    out.set(joints, f * stride)
    sx += joints[0]
    sz += joints[2]
    maxStretch = Math.max(maxStretch, stretch)
  }
  const baked: Baked = {
    period: ex.period,
    frameCount,
    frames: out,
    camera: ex.camera,
    focus: ex.focus,
    phases: ex.phases,
    center: [sx / frameCount, 0, sz / frameCount],
    maxStretch,
  }
  cache.set(id, baked)
  return baked
}

export function phaseLabel(b: Baked, phase: number): string {
  let label = ''
  for (const p of b.phases) if (phase >= p.from) label = p.label
  return label
}

// ---------------------------------------------------------------------------
// Vue et dessin
// ---------------------------------------------------------------------------

export interface View { cx: number; cy: number; scale: number; tx: number; ty: number; tz: number; distance: number }

const SWAY = 9
const CAM_DIST = 7

function projector(view: View, yaw: number, pitch: number) {
  const sy = Math.sin(yaw * RAD)
  const cy = Math.cos(yaw * RAD)
  const sp = Math.sin(pitch * RAD)
  const cp = Math.cos(pitch * RAD)
  return (wx: number, wy: number, wz: number): [number, number, number, number] => {
    const x = wx - view.tx
    const y = wy - view.ty
    const z = wz - view.tz
    const zc = x * sy * cp + y * sp + z * cy * cp
    const k = (view.distance / (view.distance - zc)) * view.scale
    return [view.cx + k * (x * cy - z * sy), view.cy - k * (-x * sy * sp + y * cp - z * cy * sp), k, zc]
  }
}

/** Cadre la vue pour que tout le cycle, balancement compris, tienne dans le canvas. */
export function fitView(b: Baked, width: number, height: number, padding = 14): View {
  let minX = Infinity, maxX = -Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity
  const count = b.frames.length / 3
  for (let i = 0; i < count; i++) {
    minX = Math.min(minX, b.frames[i * 3]); maxX = Math.max(maxX, b.frames[i * 3])
    maxY = Math.max(maxY, b.frames[i * 3 + 1])
    minZ = Math.min(minZ, b.frames[i * 3 + 2]); maxZ = Math.max(maxZ, b.frames[i * 3 + 2])
  }
  const base: View = { cx: 0, cy: 0, scale: 1, tx: (minX + maxX) / 2, ty: maxY / 2, tz: (minZ + maxZ) / 2, distance: CAM_DIST }
  let l = Infinity, r = -Infinity, bo = Infinity, t = -Infinity
  const margin = 0.17
  for (const dy of [-SWAY, 0, SWAY]) {
    const pr = projector(base, b.camera.yaw + dy, b.camera.pitch)
    for (let i = 0; i < count; i += 3) {
      const [px, py] = pr(b.frames[i * 3], b.frames[i * 3 + 1], b.frames[i * 3 + 2])
      l = Math.min(l, px - margin); r = Math.max(r, px + margin)
      bo = Math.min(bo, -py - margin); t = Math.max(t, -py + margin)
    }
    // Le socle reste visible sous le personnage.
    for (let a = 0; a < 8; a++) {
      const [px, py] = pr(b.center[0] + Math.cos(a) * 0.5, 0, b.center[2] + Math.sin(a) * 0.5)
      l = Math.min(l, px); r = Math.max(r, px); bo = Math.min(bo, -py); t = Math.max(t, -py)
    }
  }
  const scale = Math.min((width - padding * 2) / (r - l), (height - padding * 2) / (t - bo), height / 1.55)
  return { ...base, scale, cx: width / 2 - (scale * (l + r)) / 2, cy: height / 2 + (scale * (bo + t)) / 2 }
}

export const LOOK = {
  rim: '#74D6FF',
  rimFocus: '#FFB454',
  fillTop: '#12305A',
  fillBottom: '#050D1B',
  focusTop: '#5A3408',
  focusBottom: '#1F1203',
  core: '#D6F4FF',
  floor: '#2E9BFF',
}

/** [type (0 capsule, 1 sphère), A, B, rayon A, rayon B, bit musculaire, squelette visible] */
const PARTS: number[][] = [
  [0, J.hipL, J.knL, 0.078, 0.056, F.thighs, 1],
  [0, J.knL, J.anL, 0.052, 0.036, F.shanks, 1],
  [0, J.heL, J.fbL, 0.036, 0.032, 0, 0],
  [0, J.fbL, J.toL, 0.032, 0.024, 0, 0],
  [0, J.hipR, J.knR, 0.078, 0.056, F.thighs, 1],
  [0, J.knR, J.anR, 0.052, 0.036, F.shanks, 1],
  [0, J.heR, J.fbR, 0.036, 0.032, 0, 0],
  [0, J.fbR, J.toR, 0.032, 0.024, 0, 0],
  [1, J.shL, J.shL, 0.06, 0.06, F.shoulders, 0],
  [0, J.shL, J.elL, 0.052, 0.043, F.upperArms, 1],
  [0, J.elL, J.wrL, 0.041, 0.031, F.forearms, 1],
  [0, J.wrL, J.haL, 0.034, 0.022, 0, 0],
  [1, J.shR, J.shR, 0.06, 0.06, F.shoulders, 0],
  [0, J.shR, J.elR, 0.052, 0.043, F.upperArms, 1],
  [0, J.elR, J.wrR, 0.041, 0.031, F.forearms, 1],
  [0, J.wrR, J.haR, 0.034, 0.022, 0, 0],
  [0, J.neck, J.head, 0.046, 0.046, 0, 0],
  [1, J.head, J.head, BODY.headR, BODY.headR, 0, 0],
]
const HEAD_PART = PARTS.length - 1

function capsule(p: Path2D, ax: number, ay: number, ra: number, bx: number, by: number, rb: number) {
  const dx = bx - ax
  const dy = by - ay
  const d = Math.hypot(dx, dy)
  if (d <= Math.abs(ra - rb) + 0.05) {
    const big = ra >= rb
    p.arc(big ? ax : bx, big ? ay : by, big ? ra : rb, 0, Math.PI * 2)
    return
  }
  const base = Math.atan2(dy, dx)
  const al = Math.acos((ra - rb) / d)
  p.arc(ax, ay, ra, base + al, base + Math.PI * 2 - al)
  p.arc(bx, by, rb, base - al, base + al)
  p.closePath()
}

/**
 * Dessine une image. `time` (s) anime la pulsation des muscles ; `yaw` inclut
 * le balancement de caméra.
 */
export function draw(ctx: CanvasRenderingContext2D, b: Baked, view: View, phase: number, yaw: number, time: number) {
  const stride = JOINTS * 3
  const cyc = (((phase % 1) + 1) % 1) * b.frameCount
  const i0 = Math.min(b.frameCount - 1, Math.floor(cyc))
  const i1 = (i0 + 1) % b.frameCount
  const m = cyc - i0
  const pr = projector(view, yaw, b.camera.pitch)

  const X: number[] = [], Y: number[] = [], K: number[] = [], Z: number[] = [], WY: number[] = [], WX: number[] = [], WZ: number[] = []
  let zMin = Infinity, zMax = -Infinity, yTop = Infinity, yBot = -Infinity
  for (let j = 0; j < JOINTS; j++) {
    const a = i0 * stride + j * 3
    const c = i1 * stride + j * 3
    const wx = mix(b.frames[a], b.frames[c], m)
    const wy = mix(b.frames[a + 1], b.frames[c + 1], m)
    const wz = mix(b.frames[a + 2], b.frames[c + 2], m)
    const [px, py, k, z] = pr(wx, wy, wz)
    X.push(px); Y.push(py); K.push(k); Z.push(z); WX.push(wx); WY.push(wy); WZ.push(wz)
    zMin = Math.min(zMin, z); zMax = Math.max(zMax, z)
    yTop = Math.min(yTop, py); yBot = Math.max(yBot, py)
  }
  const zSpan = Math.max(0.05, zMax - zMin)
  const near = (z: number) => Math.max(0, Math.min(1, (z - zMin) / zSpan))
  const unit = view.scale / 100
  const rimW = Math.max(1.1, 1.5 * unit)

  // ── Sol ──
  const ringPath = (cx: number, cz: number, radius: number, steps = 48) => {
    const p = new Path2D()
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * Math.PI * 2
      const [x, y] = pr(cx + Math.cos(a) * radius, 0, cz + Math.sin(a) * radius)
      if (s === 0) p.moveTo(x, y)
      else p.lineTo(x, y)
    }
    p.closePath()
    return p
  }
  const fx = b.center[0]
  const fz = b.center[2]
  // Flaque de lumière : disques empilés, sans flou (moins coûteux).
  ctx.fillStyle = LOOK.floor
  ;([[0.7, 0.04], [0.56, 0.05], [0.42, 0.06], [0.28, 0.07]] as const).forEach(([r, a]) => {
    ctx.globalAlpha = a
    ctx.fill(ringPath(fx, fz, r, 32))
  })
  ctx.strokeStyle = LOOK.floor
  ;([[0.5, 0.55, 1.2], [0.95, 0.32, 1], [1.4, 0.18, 1]] as const).forEach(([r, a, w]) => {
    ctx.globalAlpha = a
    ctx.lineWidth = w
    ctx.stroke(ringPath(fx, fz, r))
  })
  ctx.lineWidth = 1
  for (let s = 0; s < 24; s++) {
    const a = (s / 24) * Math.PI * 2
    const long = s % 6 === 0
    const [x0, y0] = pr(fx + Math.cos(a) * 1.4, 0, fz + Math.sin(a) * 1.4)
    const o = long ? 1.62 : 1.5
    const [x1, y1] = pr(fx + Math.cos(a) * o, 0, fz + Math.sin(a) * o)
    ctx.globalAlpha = long ? 0.42 : 0.22
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  // Appuis : anneau sous chaque pied ou main posé.
  ;[J.baL, J.baR, J.wrL, J.wrR].forEach((j, c) => {
    const h = WY[j] - (c < 2 ? 0 : BODY.wristH)
    if (h > 0.05) return
    ctx.globalAlpha = 0.75 * (1 - Math.max(0, h) / 0.05)
    ctx.lineWidth = 1.4
    ctx.stroke(ringPath(WX[j], WZ[j], 0.1, 24))
  })
  ctx.globalAlpha = 1

  // ── Formes ──
  const paths: Path2D[] = []
  const depth: number[] = []
  for (const part of PARTS) {
    const [type, a, c, ra, rb] = part
    const p = new Path2D()
    if (type === 1) p.arc(X[a], Y[a], ra * K[a], 0, Math.PI * 2)
    else capsule(p, X[a], Y[a], ra * K[a], X[c], Y[c], rb * K[c])
    paths.push(p)
    depth.push((Z[a] + Z[c]) / 2)
  }
  depth[HEAD_PART] += 0.01

  const poly = (...js: number[]) => {
    const p = new Path2D()
    js.forEach((j, i) => (i === 0 ? p.moveTo(X[j], Y[j]) : p.lineTo(X[j], Y[j])))
    p.closePath()
    return p
  }
  const tcap = (a: number, ra: number, c: number, rc: number) => {
    const p = new Path2D()
    capsule(p, X[a], Y[a], ra * K[a], X[c], Y[c], rc * K[c])
    return p
  }
  const plate = 0.045 * K[J.waist]
  const torso = [
    { p: poly(J.waistL, J.waistR, J.hipR, J.hipL), bit: F.abdomen, plate: true },
    { p: tcap(J.pelvis, 0.1, J.waist, 0.095), bit: F.abdomen, plate: false },
    { p: tcap(J.hipL, 0.085, J.hipR, 0.085), bit: F.pelvis, plate: false },
    { p: poly(J.shL, J.shR, J.waistR, J.waistL), bit: F.thorax, plate: true },
    { p: tcap(J.waist, 0.098, J.chest, 0.108), bit: F.thorax, plate: false },
    { p: tcap(J.shL, 0.058, J.shR, 0.058), bit: F.thorax, plate: false },
  ]
  const torsoDepth = (Z[J.pelvis] + Z[J.chest]) / 2

  const grad = (top: string, bottom: string) => {
    const g = ctx.createLinearGradient(0, yTop - 10 * unit, 0, yBot + 10 * unit)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    return g
  }
  const fill = grad(LOOK.fillTop, LOOK.fillBottom)
  const fillFocus = grad(LOOK.focusTop, LOOK.focusBottom)
  const pulse = 0.14 + 0.1 * Math.sin((time * Math.PI * 2) / 1.6)
  const isFocus = (bit: number) => (bit & b.focus) !== 0

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // ── Halo : contours flous sous les volumes ──
  // Deux traits larges et translucides : un halo sans flou, léger à dessiner.
  const halo = (p: Path2D, focused: boolean, closeness: number, extra = 0) => {
    const color = focused ? LOOK.rimFocus : LOOK.rim
    const k = (focused ? 1.5 : 1) * (0.45 + 0.55 * closeness)
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.07 * k
    ctx.lineWidth = rimW * 7 + extra
    ctx.stroke(p)
    ctx.globalAlpha = 0.13 * k
    ctx.lineWidth = rimW * 4 + extra
    ctx.stroke(p)
  }
  PARTS.forEach((part, i) => halo(paths[i], isFocus(part[5]), near(depth[i])))
  torso.forEach((t) => halo(t.p, isFocus(t.bit), near(torsoDepth), t.plate ? plate * 2 : 0))

  // ── Volumes du plus lointain au plus proche ──
  const TORSO = PARTS.length
  const order = [...PARTS.map((_, i) => i), TORSO].sort(
    (a, c) => (a === TORSO ? torsoDepth : depth[a]) - (c === TORSO ? torsoDepth : depth[c]),
  )
  const coreLine = (a: number, c: number, alpha: number) => {
    ctx.globalAlpha = alpha
    ctx.strokeStyle = LOOK.core
    ctx.lineWidth = Math.max(0.8, unit)
    ctx.beginPath()
    ctx.moveTo(X[a], Y[a])
    ctx.lineTo(X[c], Y[c])
    ctx.stroke()
  }
  const jointDot = (j: number, alpha: number) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = LOOK.core
    ctx.beginPath()
    ctx.arc(X[j], Y[j], Math.max(1.2, 1.7 * unit), 0, Math.PI * 2)
    ctx.fill()
  }
  const body = (p: Path2D, focused: boolean, closeness: number, thick: number) => {
    ctx.globalAlpha = 0.5 + 0.5 * closeness
    ctx.strokeStyle = focused ? LOOK.rimFocus : LOOK.rim
    ctx.lineWidth = rimW * 2 + thick
    ctx.stroke(p)
    ctx.globalAlpha = 1
    if (thick > 0) {
      ctx.strokeStyle = focused ? fillFocus : fill
      ctx.lineWidth = thick
      ctx.stroke(p)
    }
    ctx.fillStyle = focused ? fillFocus : fill
    ctx.fill(p)
    if (closeness < 0.6) {
      ctx.globalAlpha = (0.6 - closeness) * 0.7
      ctx.fillStyle = '#02050B'
      ctx.fill(p)
    }
    if (focused) {
      ctx.globalAlpha = pulse * (0.5 + 0.5 * closeness)
      ctx.fillStyle = LOOK.rimFocus
      ctx.fill(p)
    }
  }

  for (const id of order) {
    if (id === TORSO) {
      const cl = near(torsoDepth)
      // Contours d'abord, puis volumes : les plaques se fondent en un seul tronc.
      torso.forEach((t) => {
        ctx.globalAlpha = 0.5 + 0.5 * cl
        ctx.strokeStyle = isFocus(t.bit) ? LOOK.rimFocus : LOOK.rim
        ctx.lineWidth = rimW * 2 + (t.plate ? plate * 2 : 0)
        ctx.stroke(t.p)
      })
      torso.forEach((t) => {
        const focused = isFocus(t.bit)
        ctx.globalAlpha = 1
        if (t.plate) {
          ctx.strokeStyle = focused ? fillFocus : fill
          ctx.lineWidth = plate * 2
          ctx.stroke(t.p)
        }
        ctx.fillStyle = focused ? fillFocus : fill
        ctx.fill(t.p)
        if (focused) {
          ctx.globalAlpha = pulse * (0.5 + 0.5 * cl)
          ctx.fillStyle = LOOK.rimFocus
          if (t.plate) {
            ctx.strokeStyle = LOOK.rimFocus
            ctx.lineWidth = plate * 2
            ctx.stroke(t.p)
          }
          ctx.fill(t.p)
        }
      })
      const a = 0.18 + 0.32 * cl
      coreLine(J.pelvis, J.waist, a)
      coreLine(J.waist, J.chest, a)
      coreLine(J.chest, J.neck, a)
      coreLine(J.shL, J.shR, a)
      coreLine(J.hipL, J.hipR, a)
      jointDot(J.chest, 0.35 + 0.45 * cl)
      jointDot(J.pelvis, 0.35 + 0.45 * cl)
      continue
    }
    const [, a, c, , , bit, core] = PARTS[id]
    const cl = near(depth[id])
    body(paths[id], isFocus(bit), cl, 0)
    if (core === 1) {
      coreLine(a, c, 0.18 + 0.32 * cl)
      jointDot(a, 0.35 + 0.5 * cl)
      jointDot(c, 0.35 + 0.5 * cl)
    }
    if (id === HEAD_PART) {
      // Visière : indique où regarde le mannequin.
      const hx = X[J.head]
      const hy = Y[J.head]
      const vx = X[J.face] - hx
      const vy = Y[J.face] - hy
      ctx.globalAlpha = 0.9
      if (Math.hypot(vx, vy) < 0.03 * K[J.head]) {
        ctx.fillStyle = LOOK.core
        ctx.beginPath()
        ctx.arc(hx + vx, hy + vy, Math.max(1.6, 2.4 * unit), 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.strokeStyle = LOOK.core
        ctx.lineWidth = Math.max(1.8, 2.8 * unit)
        ctx.beginPath()
        ctx.moveTo(hx + vx * 0.45, hy + vy * 0.45)
        ctx.lineTo(hx + vx * 0.94, hy + vy * 0.94)
        ctx.stroke()
      }
    }
  }
  ctx.globalAlpha = 1
}

export const CAMERA_SWAY = SWAY

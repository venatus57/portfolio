// Moteur du bonhomme : squelette, poses, allures sans glissement, physique,
// navigation entre les fenêtres. Écrit pour la démo, en unités de hauteur du
// corps (H) : le monde se mesure en pixels, les poses en fractions de H.

export interface Win {
  id: string
  title: string
  x: number
  y: number
  w: number
  h: number
  open: boolean
  z: number
}

export interface WorldInfo {
  width: number
  height: number
  groundY: number
  wins: Win[]
}

interface V {
  x: number
  y: number
}

type Pose = number[]
type Landing = 'light' | 'roll' | 'hero' | 'heavy'
type State = 'idle' | 'walk' | 'turn' | 'crouch' | 'air' | 'land' | 'held' | 'hang' | 'climb' | 'pullup'

// ---------- Squelette (fractions de H) ----------
const LB = 0.12
const UB = 0.12
const NECK_L = 0.05
const HEAD_R = 0.13
const ARM = 0.17
const FORE = 0.15
const HAND = 0.045
const THIGH = 0.22
const SHIN = 0.22
const FOOT = 0.075
const LIFT0 = 0.017 // demi-épaisseur du trait : la semelle touche la surface

// Disposition d'une pose (tableau de nombres, interpolable)
const HX = 0, HY = 1, LEAN = 2, BEND = 3, NECK = 4, LOOK = 5
const F0X = 6, F0Y = 7, F1X = 8, F1Y = 9, T0 = 10, T1 = 11
const H0X = 12, H0Y = 13, H1X = 14, H1Y = 15, FI0 = 16, FI1 = 17
const N = 18

// ---------- Physique (H/s, H/s²) ----------
const G = 16
const FLOAT_G = 0.5
const FLOAT_V = 2.2
const DT = 1 / 120
const WALK_V = 0.54
const RUN_V = 1.43
const JUMP_MAX = 1.6
const JUMP_VX = 2.6
const HANDS_UP = 1.0 // mains levées au-dessus des pieds

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
const frac = (v: number) => v - Math.floor(v)

function mulberry(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Construction des poses ----------
function spine(p: Pose) {
  const a1 = p[LEAN]
  const a2 = a1 + p[BEND]
  const a3 = a2 + p[NECK]
  const hip = { x: p[HX], y: p[HY] }
  const mid = { x: hip.x + LB * Math.sin(a1), y: hip.y + LB * Math.cos(a1) }
  const sh = { x: mid.x + UB * Math.sin(a2), y: mid.y + UB * Math.cos(a2) }
  const nk = { x: sh.x + NECK_L * Math.sin(a3), y: sh.y + NECK_L * Math.cos(a3) }
  const head = { x: nk.x + HEAD_R * Math.sin(a3) + p[LOOK], y: nk.y + HEAD_R * Math.cos(a3) }
  return { hip, mid, sh, nk, head }
}

/** Main au bout d'un bras donné par angles (0 = pendant, + = vers l'avant). */
function armFK(p: Pose, ang: number, bend: number): [number, number] {
  const { sh } = spine(p)
  const ex = sh.x + ARM * Math.sin(ang)
  const ey = sh.y - ARM * Math.cos(ang)
  return [ex + FORE * Math.sin(ang + bend), ey - FORE * Math.cos(ang + bend)]
}

interface PoseSpec {
  hip?: [number, number]
  lean?: number
  bend?: number
  neck?: number
  look?: number
  f0?: [number, number]
  f1?: [number, number]
  t0?: number
  t1?: number
  a0?: [number, number]
  a1?: [number, number]
  h0?: [number, number]
  h1?: [number, number]
  fist0?: number
  fist1?: number
}

function P(o: PoseSpec): Pose {
  const p: Pose = new Array(N).fill(0)
  p[HX] = o.hip?.[0] ?? -0.005
  p[HY] = o.hip?.[1] ?? 0.434
  p[LEAN] = o.lean ?? 0.06
  p[BEND] = o.bend ?? 0.03
  p[NECK] = o.neck ?? 0.05
  p[LOOK] = o.look ?? 0
  const f0 = o.f0 ?? [-0.035, 0]
  const f1 = o.f1 ?? [0.03, 0]
  p[F0X] = f0[0]; p[F0Y] = f0[1]; p[F1X] = f1[0]; p[F1Y] = f1[1]
  p[T0] = o.t0 ?? 0
  p[T1] = o.t1 ?? 0
  const h0 = o.h0 ?? armFK(p, (o.a0 ?? [0.1, 0.18])[0], (o.a0 ?? [0.1, 0.18])[1])
  const h1 = o.h1 ?? armFK(p, (o.a1 ?? [0.15, 0.2])[0], (o.a1 ?? [0.15, 0.2])[1])
  p[H0X] = h0[0]; p[H0Y] = h0[1]; p[H1X] = h1[0]; p[H1Y] = h1[1]
  p[FI0] = o.fist0 ?? 0
  p[FI1] = o.fist1 ?? 0
  return p
}

function shiftPose(p: Pose, dx: number, dy: number): Pose {
  const q = p.slice()
  for (const i of [HX, F0X, F1X, H0X, H1X]) q[i] += dx
  for (const i of [HY, F0Y, F1Y, H0Y, H1Y]) q[i] += dy
  return q
}

function mixPose(a: Pose, b: Pose, t: number): Pose {
  const q = new Array(N)
  for (let i = 0; i < N; i++) q[i] = a[i] + (b[i] - a[i]) * t
  return q
}

interface Key {
  t: number
  p: Pose
}

/** Catmull-Rom entre images clés : mouvement continu, sans arrêt sec aux clés. */
function sampleKeys(keys: Key[], t: number): Pose {
  if (t <= keys[0].t) return keys[0].p.slice()
  const last = keys[keys.length - 1]
  if (t >= last.t) return last.p.slice()
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1].t) i++
  const k1 = keys[i], k2 = keys[i + 1]
  const k0 = keys[i - 1] ?? k1
  const k3 = keys[i + 2] ?? k2
  const u = (t - k1.t) / (k2.t - k1.t)
  const u2 = u * u, u3 = u2 * u
  const q = new Array(N)
  for (let j = 0; j < N; j++) {
    const p0 = k0.p[j], p1 = k1.p[j], p2 = k2.p[j], p3 = k3.p[j]
    q[j] = 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  }
  return q
}

const STAND = P({})

function idlePose(time: number, shift: number, look: number): Pose {
  const b = Math.sin((time * 2 * Math.PI) / 3.6)
  return P({
    hip: [-0.005 + 0.022 * shift, 0.434 + 0.004 * b - 0.006 * Math.abs(shift)],
    lean: 0.06 + 0.006 * b,
    bend: 0.03 + 0.014 * b,
    neck: 0.05 + 0.05 * Math.abs(look) - 0.01 * b,
    look: 0.024 * look,
    a0: [0.1 + 0.02 * b - 0.04 * shift, 0.18],
    a1: [0.15 + 0.02 * b + 0.04 * shift, 0.2],
  })
}

// Accroupi d'appel, poses en l'air
const CROUCH = P({ hip: [0, 0.3], lean: 0.42, bend: 0.06, neck: 0.05, f0: [-0.06, 0], f1: [0.06, 0], a0: [-0.7, 0.35], a1: [-0.6, 0.3] })
const AIR_UP = P({ hip: [0, 0.44], lean: 0.12, neck: 0.02, f0: [-0.1, 0.15], f1: [0.1, 0.2], t0: -0.4, t1: -0.2, a0: [2.05, 0.35], a1: [1.75, 0.4] })
const AIR_DOWN = P({ hip: [0, 0.43], lean: 0.1, neck: 0.08, f0: [-0.05, 0.03], f1: [0.07, 0.06], t0: -0.15, t1: 0.05, a0: [1.4, 0.45], a1: [1.1, 0.45] })
const AIR_GRAB = P({ hip: [0, 0.44], lean: 0.02, neck: -0.05, f0: [-0.06, 0.06], f1: [0.06, 0.1], t0: -0.3, t1: -0.2, a0: [3.05, 0.06], a1: [3.0, 0.08] })

function landKeys(type: Landing, scale: number): { keys: Key[]; dur: number; shift: number } {
  if (type === 'light') {
    const s = clamp(scale, 0.35, 1.5)
    const d = 0.32 + 0.18 * s
    return {
      dur: d,
      shift: 0,
      keys: [
        { t: 0, p: P({ hip: [0, 0.434 - 0.07 * s], lean: 0.06 + 0.2 * s, neck: 0.08, f0: [-0.06, 0], f1: [0.07, 0], a0: [0.25 + 0.4 * s, 0.35], a1: [0.3 + 0.35 * s, 0.35] }) },
        { t: 0.1 * d / 0.5, p: P({ hip: [0, 0.434 - 0.12 * s], lean: 0.08 + 0.28 * s, neck: 0.1, f0: [-0.06, 0], f1: [0.07, 0], a0: [0.3 + 0.35 * s, 0.45], a1: [0.35 + 0.3 * s, 0.45] }) },
        { t: d * 0.62, p: P({ hip: [0, 0.425], lean: 0.08, f0: [-0.05, 0], f1: [0.055, 0], a0: [0.15, 0.25], a1: [0.2, 0.25] }) },
        { t: d, p: STAND },
      ],
    }
  }
  if (type === 'heavy') {
    const squash = P({ hip: [0.02, 0.19], lean: 0.85, bend: 0.25, neck: 0.35, f0: [-0.12, 0], f1: [0.11, 0], t0: 0.05, h0: [0.24, 0.015], h1: [0.29, 0.015] })
    return {
      dur: 1.55,
      shift: 0,
      keys: [
        { t: 0, p: P({ hip: [0, 0.3], lean: 0.45, neck: 0.15, f0: [-0.1, 0], f1: [0.1, 0], a0: [0.9, 0.4], a1: [1.0, 0.4] }) },
        { t: 0.1, p: squash },
        { t: 0.6, p: P({ hip: [0.02, 0.205], lean: 0.8, bend: 0.25, neck: 0.3, f0: [-0.12, 0], f1: [0.11, 0], h0: [0.24, 0.015], h1: [0.29, 0.015] }) },
        { t: 0.98, p: P({ hip: [0, 0.33], lean: 0.5, bend: 0.1, neck: 0.15, f0: [-0.08, 0], f1: [0.07, 0], h0: [0.12, 0.24], h1: [0.15, 0.24] }) },
        { t: 1.3, p: P({ hip: [-0.005, 0.425], lean: 0.1, f0: [-0.05, 0], f1: [0.04, 0] }) },
        { t: 1.55, p: STAND },
      ],
    }
  }
  if (type === 'hero') {
    const low = (dy: number, nk: number) =>
      P({ hip: [0, 0.24 + dy], lean: 1.0, bend: 0.15, neck: nk, f0: [0.2, 0], f1: [-0.32, 0], t1: Math.PI - 0.15, h1: [0.18, 0.04], h0: [-0.1, 0.38 + dy], fist1: 1, fist0: 0.4 })
    const sx = 0.17
    const proud = P({ hip: [sx - 0.01, 0.44], lean: -0.03, bend: -0.12, neck: -0.16, f0: [sx - 0.03, 0], f1: [sx + 0.035, 0], a0: [-0.18, 0.15], a1: [-0.12, 0.15], fist0: 1, fist1: 1 })
    return {
      dur: 1.7,
      shift: sx,
      keys: [
        { t: 0, p: P({ hip: [0, 0.3], lean: 0.7, bend: 0.1, neck: 0.25, f0: [0.15, 0], f1: [-0.2, 0.03], h1: [0.25, 0.08], h0: [-0.05, 0.4], fist1: 1 }) },
        { t: 0.12, p: low(0, 0.35) },
        { t: 0.55, p: low(0.008, 0.3) },
        { t: 0.86, p: low(0.012, 0.2) },
        { t: 1.06, p: P({ hip: [0.07, 0.34], lean: 0.55, bend: 0.05, neck: 0.1, f0: [0.2, 0], f1: [-0.08, 0.09], t1: -0.4, h1: [0.24, 0.2], h0: [-0.02, 0.36], fist1: 1 }) },
        { t: 1.24, p: P({ hip: [sx - 0.01, 0.43], lean: 0.02, bend: -0.06, neck: -0.08, f0: [sx - 0.03, 0], f1: [sx + 0.04, 0.012], a0: [-0.12, 0.2], a1: [-0.05, 0.2], fist0: 1, fist1: 1 }) },
        { t: 1.48, p: proud },
        { t: 1.7, p: shiftPose(STAND, sx, 0) },
      ],
    }
  }
  // roulade
  const tuck = P({ hip: [0, 0.22], lean: 1.2, bend: 0.4, neck: 0.3, f0: [0.07, 0.13], f1: [0.11, 0.15], t0: -0.6, t1: -0.6, h0: [0.2, 0.19], h1: [0.23, 0.18], fist0: 1, fist1: 1 })
  return {
    dur: 0.82,
    shift: 0,
    keys: [
      { t: 0, p: P({ hip: [0, 0.27], lean: 0.8, bend: 0.2, neck: 0.4, f0: [-0.06, 0], f1: [0.08, 0], h0: [0.3, 0.03], h1: [0.34, 0.03] }) },
      { t: 0.13, p: tuck },
      { t: 0.5, p: tuck },
      { t: 0.62, p: P({ hip: [0, 0.25], lean: 0.7, bend: 0.15, neck: 0.25, f0: [-0.05, 0], f1: [0.06, 0], h0: [0.22, 0.06], h1: [0.26, 0.05] }) },
      { t: 0.82, p: STAND },
    ],
  }
}

// Repère du coin : (0,0) = coin du dessus de la fenêtre, x vers l'intérieur.
const HANG = P({ hip: [-0.11, -0.52], lean: -0.1, bend: -0.04, neck: -0.32, f0: [-0.08, -0.95], f1: [-0.13, -0.93], t0: -0.5, t1: -0.4, h0: [0.02, 0], h1: [0.05, 0] })
const PULL_SHIFT = 0.25
const PULL_KEYS: Key[] = [
  { t: 0, p: HANG },
  { t: 0.35, p: P({ hip: [-0.08, -0.3], lean: 0.08, neck: 0.05, f0: [-0.14, -0.62], f1: [-0.03, -0.68], t0: -0.6, t1: -0.3, h0: [0.03, 0], h1: [0.06, 0] }) },
  { t: 0.6, p: P({ hip: [-0.02, 0.03], lean: 0.95, bend: 0.15, neck: 0.25, f0: [-0.1, -0.36], f1: [0.08, 0], t0: -0.7, h0: [0.3, 0], h1: [0.34, 0] }) },
  { t: 0.86, p: P({ hip: [0.14, 0.23], lean: 0.6, bend: 0.1, neck: 0.18, f0: [0.07, 0], f1: [0.19, 0], h0: [0.33, 0.06], h1: [0.36, 0.05] }) },
  { t: 1.15, p: shiftPose(STAND, PULL_SHIFT, 0) },
]

// ---------- Cinématique inverse à deux os ----------
function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, sign: number) {
  let dx = tx - ax, dy = ty - ay
  let d = Math.hypot(dx, dy)
  if (d < 1e-6) { dx = 0; dy = -1; d = 1e-6 }
  const ux = dx / d, uy = dy / d
  const dd = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9999)
  const c = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1)
  const th = sign * Math.acos(c)
  const jx = ax + l1 * (ux * Math.cos(th) - uy * Math.sin(th))
  const jy = ay + l1 * (ux * Math.sin(th) + uy * Math.cos(th))
  return { jx, jy, ex: ax + ux * dd, ey: ay + uy * dd }
}

// ---------- Squelette à l'écran ----------
export interface Skel {
  body: V[] // bassin, milieu du dos, épaules, haut du cou
  head: V
  headR: number
  legs: V[][] // [hanche, genou, cheville, orteil]
  arms: V[][] // [épaule, coude, poignet, bout de main]
  fist: number[]
  near: number
}

interface Surface {
  id: string
  x0: number
  x1: number
  y: number
  base: number
  win?: Win
}

interface Hop {
  type: 'jump' | 'grab' | 'climb'
  surf: string
  startX: number
  dir: 1 | -1
  vx: number // H/s
  vy0: number // H/s
  float: boolean
  winId?: string
  side?: 0 | 1
  landX?: number
}

interface Foot {
  stance: boolean
  plant: number
  liftX: number
  liftY: number
  liftT: number
  x: number
  y: number
  toe: number
}

interface Sign {
  ch: string
  t: number
}

// ---------- Simulation balistique partagée (planification = exécution) ----------
function gravityAt(vyUp: number, float: boolean) {
  return float && Math.abs(vyUp) < FLOAT_V ? G * FLOAT_G : G
}
function riseOf(vy0: number, float: boolean) {
  let y = 0, v = vy0, t = 0
  while (v > 0 && t < 5) {
    v -= gravityAt(v, float) * DT
    y += v * DT
    t += DT
  }
  return { h: y, t }
}
function vyForApex(h: number, float: boolean) {
  let lo = 0, hi = 14
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2
    if (riseOf(m, float).h < h) lo = m
    else hi = m
  }
  return hi
}
/** Temps de vol jusqu'à `drop` H sous le point de départ (en descente). */
function flightTime(vy0: number, drop: number, float: boolean) {
  let y = 0, v = vy0, t = 0
  while (t < 6) {
    v -= gravityAt(v, float) * DT
    y += v * DT
    t += DT
    if (v < 0 && y <= -drop) return t
  }
  return t
}

export interface EngineInfo {
  state: State
  x: number
  y: number
  surf: string
  facing: number
  landing: Landing | null
  bbox: [number, number, number, number]
  goal: string | null
}

export class StickEngine {
  H: number
  world: WorldInfo
  reduced = false
  paused = false
  /** Augmente à chaque pas : le dessin n'est refait que si quelque chose a bougé. */
  version = 0
  private rng: () => number = Math.random
  state: State = 'idle'
  private t = 0
  private clock = 0
  // ancrage
  private surfId = 'ground'
  private relX = 0
  private root: V = { x: 0, y: 0 }
  private f = 1
  private dir: 1 | -1 = 1
  // poses
  private cur: Pose = STAND.slice()
  private from: Pose = STAND.slice()
  private blendT = 1
  private blendDur = 0
  private liftFeet = false
  private pivot: V = { x: 0, y: 0.5 }
  private anchor: V = { x: 0, y: 0 }
  private phi = 0
  private omega = 0
  // repos
  private shift = 0
  private shiftTarget = 0
  private look = 0
  private lookTarget = 0
  private nextShift = 3
  private nextLook = 2
  private wanderAt = 0
  // marche
  private walkTarget = 0
  private walkRun = false
  private speed = 0
  private accel = 0
  private phase = 0
  private feet: Foot[] = [this.newFoot(), this.newFoot()]
  // objectif
  private goal: { surf: string; x: number; run: boolean; tries: number } | null = null
  private turnFrom = 1
  // air
  private vx = 0
  private vy = 0
  private thrown = false
  private float = false
  private bounced = false
  private pending: Landing | null = null
  private forced: Landing | null = null
  private airHop: Hop | null = null
  private crouchHop: Hop | null = null
  // réception
  private landType: Landing | null = null
  private lastLanding: Landing | null = null
  private landKeyset: { keys: Key[]; dur: number; shift: number } | null = null
  private rollDir = 1
  private rollDist = 0
  private rollStart = 0
  // coin, escalade
  private edgeWin = ''
  private edgeSide: 0 | 1 = 0
  private climbUp = 0 // px montés
  private climbPhase = 0
  private hangT = 0
  // tenu
  private grabSeg = 0
  private grabU = 0
  private cursor: V = { x: 0, y: 0 }
  private grabOffset: V = { x: 0, y: 0 }
  private hist: { t: number; x: number; y: number }[] = []
  private cvx = 0
  private cax = 0
  private lastCursor: V = { x: 0, y: 0 }
  private lastHeldSign = 0
  // rendu
  skel: Skel | null = null
  private signs: Sign[] = []
  private local: { body: V[]; head: V; legs: V[][]; arms: V[][] } | null = null

  constructor(H: number, world: WorldInfo, startX: number) {
    this.H = H
    this.world = world
    this.relX = startX
    this.root = { x: startX, y: world.groundY }
    this.wanderAt = 6 + Math.random() * 8
    this.compose()
  }

  private newFoot(): Foot {
    return { stance: true, plant: 0, liftX: 0, liftY: 0, liftT: 0, x: 0, y: 0, toe: 0 }
  }

  seed(n: number) {
    this.rng = mulberry(n)
  }

  // ---------- Monde ----------
  private surfaces(): Surface[] {
    const w = this.world
    const list: Surface[] = [{ id: 'ground', x0: 0, x1: w.width, y: w.groundY, base: 0 }]
    for (const win of w.wins) if (win.open) list.push({ id: win.id, x0: win.x, x1: win.x + win.w, y: win.y, base: win.x, win })
    return list
  }
  private surf(id: string) {
    return this.surfaces().find((s) => s.id === id) ?? null
  }
  private range(s: Surface): [number, number] {
    const m = s.id === 'ground' ? 0.3 * this.H : 0.14 * this.H
    const a = Math.max(s.x0 + m, 0.3 * this.H)
    const b = Math.min(s.x1 - m, this.world.width - 0.3 * this.H)
    return [a, Math.max(a, b)]
  }
  private winById(id: string) {
    return this.world.wins.find((w) => w.id === id && w.open) ?? null
  }

  // ---------- Changements d'état ----------
  private setState(s: State, blend: number, lift = false) {
    this.state = s
    this.t = 0
    this.from = this.cur.slice()
    this.blendT = 0
    this.blendDur = blend
    this.liftFeet = lift
  }
  /** Change le repère (origine du squelette) sans saut visible. */
  private moveFrame(nx: number, ny: number) {
    const H = this.H
    const sx = Math.sign(this.f) || 1
    const dx = ((this.root.x - nx) / H) * sx
    const dy = -(this.root.y - ny) / H
    this.cur = shiftPose(this.cur, dx, dy)
    this.from = shiftPose(this.from, dx, dy)
    this.root = { x: nx, y: ny }
  }

  sign(ch: string) {
    this.signs.push({ ch, t: 0 })
  }

  private say(ch: string) {
    if (!this.signs.some((s) => s.ch === ch && s.t < 0.6)) this.sign(ch)
  }

  // ---------- Commandes ----------
  walkTo(x: number, run = false) {
    if (!this.grounded()) return
    this.goal = { surf: this.surfId, x, run, tries: 0 }
  }
  goTo(surfId: string, x: number, run = false) {
    if (!this.grounded()) return
    this.goal = { surf: surfId, x, run, tries: 0 }
  }
  turnAround() {
    if (this.state === 'idle') this.startTurn()
  }
  grounded() {
    return this.state === 'idle' || this.state === 'walk' || this.state === 'turn'
  }

  throwFrom(x: number, y: number, vxH: number, vyH: number, landing?: Landing) {
    this.goal = null
    this.root = { x, y }
    this.vx = vxH * this.H
    this.vy = vyH * this.H
    this.setState('air', 0.15)
    this.thrown = true
    this.float = false
    this.bounced = false
    this.pending = null
    this.forced = landing ?? null
    this.airHop = null
    this.pivot = { x: 0, y: 0.5 }
    this.omega = 0
  }

  /** La fenêtre a disparu pendant une suspension ou une escalade : il tombe. */
  private fallFromEdge() {
    const minF = Math.min(this.cur[F0Y], this.cur[F1Y])
    this.phi = 0
    this.omega = 0
    this.moveFrame(this.root.x, this.root.y - minF * this.H)
    this.pivot = { x: 0, y: 0.5 }
    this.startFall()
  }

  private startFall() {
    this.goal = null
    this.vx = 0
    this.vy = 0
    this.setState('air', 0.25)
    this.thrown = true
    this.float = false
    this.bounced = false
    this.pending = null
    this.forced = null
    this.airHop = null
    this.pivot = { x: 0, y: 0.5 }
  }

  // ---------- Saisie ----------
  hitTest(x: number, y: number, tol: number) {
    const sk = this.skel
    if (!sk) return false
    if (Math.hypot(x - sk.head.x, y - sk.head.y) < sk.headR + tol) return true
    for (const seg of this.segments()) if (distSeg(x, y, seg[0], seg[1]) < tol) return true
    return false
  }

  private segments(): [V, V][] {
    const sk = this.skel
    if (!sk) return []
    const s: [V, V][] = []
    for (let i = 0; i < 3; i++) s.push([sk.body[i], sk.body[i + 1]])
    s.push([sk.body[3], sk.head])
    for (const l of sk.legs) for (let i = 0; i < 3; i++) s.push([l[i], l[i + 1]])
    for (const a of sk.arms) for (let i = 0; i < 3; i++) s.push([a[i], a[i + 1]])
    return s
  }
  private localSegments(): [V, V][] {
    const L = this.local
    if (!L) return []
    const s: [V, V][] = []
    for (let i = 0; i < 3; i++) s.push([L.body[i], L.body[i + 1]])
    s.push([L.body[3], L.head])
    for (const l of L.legs) for (let i = 0; i < 3; i++) s.push([l[i], l[i + 1]])
    for (const a of L.arms) for (let i = 0; i < 3; i++) s.push([a[i], a[i + 1]])
    return s
  }

  grab(x: number, y: number, time: number) {
    const segs = this.segments()
    let best = 0, bu = 0, bd = Infinity
    segs.forEach((sg, i) => {
      const { d, u } = projSeg(x, y, sg[0], sg[1])
      if (d < bd) { bd = d; best = i; bu = u }
    })
    const sg = segs[best]
    const gp = { x: lerp(sg[0].x, sg[1].x, bu), y: lerp(sg[0].y, sg[1].y, bu) }
    this.grabSeg = best
    this.grabU = bu
    this.cursor = { x, y }
    this.lastCursor = { x, y }
    this.grabOffset = { x: gp.x - x, y: gp.y - y }
    this.hist = [{ t: time, x, y }]
    this.cvx = 0
    this.cax = 0
    this.goal = null
    // pivot = point saisi dans le repère local, pour que rien ne saute
    const ls = this.localSegments()[best]
    if (ls) this.pivot = this.toLocalPivot({ x: lerp(ls[0].x, ls[1].x, bu), y: lerp(ls[0].y, ls[1].y, bu) })
    this.anchor = gp
    this.setState('held', 0.22)
    this.omega += (this.rng() - 0.5) * 0.6
    this.sign('!')
    this.lastHeldSign = 0
  }
  drag(x: number, y: number, time: number) {
    if (this.state !== 'held') return
    this.cursor = { x: clamp(x, 0, this.world.width), y: clamp(y, 0, this.world.height) }
    this.hist.push({ t: time, x: this.cursor.x, y: this.cursor.y })
    while (this.hist.length > 2 && time - this.hist[0].t > 0.25) this.hist.shift()
  }
  release(time: number, override?: { vx: number; vy: number }) {
    if (this.state !== 'held') return
    let vx = 0, vy = 0
    if (override) {
      vx = override.vx * this.H
      vy = override.vy * this.H
    } else {
      const last = this.hist[this.hist.length - 1]
      const old = this.hist.find((h) => time - h.t <= 0.08) ?? last
      const span = last.t - old.t
      if (span > 0.012 && time - last.t < 0.1) {
        vx = (last.x - old.x) / span
        vy = (last.y - old.y) / span
      }
    }
    const max = 25 * this.H
    const m = Math.hypot(vx, vy)
    if (m > max) { vx *= max / m; vy *= max / m }
    // repère du vol : pivot au centre du corps, même image à l'écran
    const np = { x: 0, y: 0.5 }
    const a = this.screenOf(np)
    this.pivot = np
    this.anchor = a
    const ps = this.pivS(np)
    this.root = { x: a.x - ps.x, y: a.y - ps.y }
    this.vx = vx
    this.vy = vy
    this.setState('air', 0.25)
    this.thrown = true
    this.float = false
    this.bounced = false
    this.pending = null
    this.forced = null
    this.airHop = null
  }

  private toLocalPivot(lp: V): V {
    // lp est en coordonnées locales orientées (x déjà multiplié par f) : on garde tel quel
    return { x: lp.x, y: lp.y }
  }
  private pivS(p: V): V {
    return { x: p.x * this.H, y: -(p.y + LIFT0) * this.H }
  }
  private screenOf(lp: V): V {
    const ps = this.pivS(this.pivot)
    const q = this.pivS(lp)
    const dx = q.x - ps.x, dy = q.y - ps.y
    const c = Math.cos(this.phi), s = Math.sin(this.phi)
    return { x: this.anchor.x + dx * c - dy * s, y: this.anchor.y + dx * s + dy * c }
  }

  // ---------- Boucle ----------
  update(dt: number) {
    if (this.paused) return
    this.advance(dt)
  }
  step(seconds: number) {
    let left = seconds
    while (left > 1e-6) {
      const d = Math.min(DT, left)
      this.advance(d)
      left -= d
    }
  }

  private advance(dt: number) {
    this.version++
    this.clock += dt
    this.t += dt
    for (const s of this.signs) s.t += dt
    this.signs = this.signs.filter((s) => s.t < 1.3)
    const H = this.H

    // ancrage aux surfaces (emporté par la fenêtre)
    if (this.grounded() || this.state === 'crouch' || this.state === 'land') {
      const s = this.surf(this.surfId)
      if (!s) {
        this.startFall()
      } else {
        const [a, b] = this.range(s)
        if (this.state !== 'land') this.relX = clamp(this.relX, a - s.base - 0.25 * H, b - s.base + 0.25 * H)
        this.root = { x: s.base + this.relX, y: s.y }
      }
    }
    if (this.state === 'hang' || this.state === 'climb' || this.state === 'pullup') {
      if (!this.winById(this.edgeWin)) this.fallFromEdge()
    }

    let target: Pose
    switch (this.state) {
      case 'idle':
        target = this.updIdle(dt)
        break
      case 'walk':
        target = this.updWalk(dt)
        break
      case 'turn':
        target = this.updTurn()
        break
      case 'crouch':
        target = this.updCrouch()
        break
      case 'air':
        target = this.updAir(dt)
        break
      case 'land':
        target = this.updLand(dt)
        break
      case 'held':
        target = this.updHeld(dt)
        break
      case 'hang':
        target = this.updHang(dt)
        break
      case 'climb':
        target = this.updClimb(dt)
        break
      default:
        target = this.updPull(dt)
    }

    // mélange vers la nouvelle pose
    if (this.blendT < 1 && this.blendDur > 0) {
      this.blendT = Math.min(1, this.blendT + dt / this.blendDur)
      const e = smooth(this.blendT)
      const q = mixPose(this.from, target, e)
      if (this.liftFeet) {
        const arc = Math.sin(Math.PI * this.blendT)
        for (const [ix, iy] of [[F0X, F0Y], [F1X, F1Y]]) {
          const d = Math.abs(this.from[ix] - target[ix])
          if (d > 0.015) q[iy] += arc * Math.min(0.07, d * 0.6)
        }
      }
      this.cur = q
    } else {
      this.blendT = 1
      this.cur = target
    }
    this.compose()
  }

  // ---------- Repos ----------
  private updIdle(dt: number): Pose {
    this.phi *= Math.exp(-dt * 20)
    this.pivot = { x: 0, y: 0.5 }
    this.nextShift -= dt
    this.nextLook -= dt
    if (this.nextShift <= 0) {
      const r = this.rng()
      this.shiftTarget = r < 0.35 ? 0 : r < 0.68 ? 1 : -1
      this.nextShift = 4 + this.rng() * 5
    }
    if (this.nextLook <= 0) {
      const r = this.rng()
      this.lookTarget = r < 0.4 ? 0 : (this.rng() < 0.5 ? -1 : 1) * (0.6 + 0.4 * this.rng())
      this.nextLook = 2.5 + this.rng() * 3.5
    }
    this.shift += (this.shiftTarget - this.shift) * (1 - Math.exp(-dt * 2.2))
    this.look += (this.lookTarget - this.look) * (1 - Math.exp(-dt * 4))
    if (this.goal) {
      if (this.t > 0.15) this.processGoal()
    } else if (!this.reduced) {
      this.wanderAt -= dt
      if (this.wanderAt <= 0) {
        this.wander()
        this.wanderAt = 8 + this.rng() * 14
      }
    }
    return idlePose(this.clock, this.shift, this.look)
  }

  private wander() {
    const H = this.H
    const s = this.surf(this.surfId)
    if (!s) return
    const others = this.surfaces().filter((o) => o.id !== s.id)
    if (others.length && this.rng() < 0.3) {
      const o = others[Math.floor(this.rng() * others.length)]
      const [a, b] = this.range(o)
      this.goal = { surf: o.id, x: lerp(a, b, 0.2 + 0.6 * this.rng()), run: false, tries: 0 }
      return
    }
    const [a, b] = this.range(s)
    if (b - a < 2 * H) return
    let x = this.root.x
    for (let i = 0; i < 8 && Math.abs(x - this.root.x) < 1.6 * H; i++) x = lerp(a, b, this.rng())
    if (Math.abs(x - this.root.x) < 1.6 * H) return
    const run = Math.abs(x - this.root.x) > 7 * H && this.rng() < 0.4
    this.goal = { surf: s.id, x, run, tries: 0 }
  }

  private processGoal() {
    const g = this.goal
    if (!g) return
    const H = this.H
    const s = this.surf(this.surfId)
    if (!s) return
    if (s.id === g.surf) {
      const [a, b] = this.range(s)
      const tx = clamp(g.x, a, b)
      if (Math.abs(tx - this.root.x) < 0.05 * H) {
        this.goal = null
        return
      }
      this.beginWalk(tx, g.run)
      return
    }
    g.tries++
    if (g.tries > 7) {
      this.goal = null
      this.say('?')
      return
    }
    const hop = this.plan(s, g)
    if (!hop) {
      this.goal = null
      this.say('?')
      return
    }
    if (Math.abs(hop.startX - this.root.x) > 0.06 * H) {
      g.tries--
      this.beginWalk(hop.startX, g.run)
      return
    }
    if (Math.sign(this.f) !== hop.dir) {
      g.tries--
      this.startTurn()
      return
    }
    this.relX = hop.startX - s.base
    if (hop.type === 'climb') {
      this.edgeWin = hop.winId!
      this.edgeSide = hop.side!
      const w = this.winById(hop.winId!)!
      const wallX = hop.side === 0 ? w.x : w.x + w.w
      this.moveFrame(wallX, s.y)
      this.climbUp = 0
      this.climbPhase = 0
      this.setState('climb', 0.32)
      return
    }
    this.crouchHop = hop
    this.setState('crouch', 0.22 * 0.9)
  }

  private beginWalk(tx: number, run: boolean) {
    const want = tx > this.root.x ? 1 : -1
    if (Math.sign(this.f) !== want) {
      this.startTurn()
      return
    }
    const s = this.surf(this.surfId)!
    this.walkTarget = tx - s.base
    this.walkRun = run
    this.speed = 0
    this.accel = 0
    this.phase = 0.56
    // les pieds partent d'où ils sont : aucun glissement au démarrage
    const p = this.cur
    const sx = this.dir
    const H = this.H
    for (let i = 0; i < 2; i++) {
      const ft = this.feet[i]
      const lx = p[i ? F1X : F0X]
      ft.x = lx
      ft.y = p[i ? F1Y : F0Y]
      ft.toe = p[i ? T1 : T0]
      ft.stance = true
      ft.plant = this.relX + (lx * sx * H)
    }
    this.setState('walk', 0.2)
  }

  private startTurn() {
    this.turnFrom = Math.sign(this.f) || 1
    this.setState('turn', 0.12)
  }

  private updTurn(): Pose {
    const d = 0.36
    const u = smooth(this.t / d)
    this.f = this.turnFrom * Math.cos(Math.PI * u)
    if (this.t >= d) {
      this.f = -this.turnFrom
      this.dir = this.f > 0 ? 1 : -1
      this.setState('idle', 0.1)
      this.t = 0.12
    }
    const p = idlePose(this.clock, 0, 0)
    // petit transfert d'appui pendant le pivot
    p[HY] -= 0.012 * Math.sin(Math.PI * u)
    p[F1Y] += 0.025 * Math.max(0, Math.sin(Math.PI * clamp(u * 2, 0, 1)))
    p[F0Y] += 0.025 * Math.max(0, Math.sin(Math.PI * clamp(u * 2 - 1, 0, 1)))
    return p
  }

  // ---------- Marche et course (phase liée à la distance) ----------
  private updWalk(dt: number): Pose {
    const H = this.H
    const s = this.surf(this.surfId)!
    const modeV = (this.walkRun ? RUN_V : WALK_V) * H
    const remaining = (this.walkTarget - this.relX) * this.dir
    const ramp = modeV * smooth(this.t / 0.3)
    const brake = Math.sqrt(Math.max(0, 2 * (modeV / 0.34) * Math.max(0, remaining)))
    const want = Math.min(ramp, brake, modeV)
    const prev = this.speed
    this.speed += clamp(want - this.speed, -modeV * dt * 6, modeV * dt * 5)
    if (remaining <= 0.004 * H) this.speed = 0
    this.accel += ((this.speed - prev) / Math.max(dt, 1e-4) - this.accel) * (1 - Math.exp(-dt * 8))
    let dist = this.speed * dt
    if (dist > remaining) dist = Math.max(0, remaining)
    this.relX += dist * this.dir
    this.root = { x: s.base + this.relX, y: s.y }

    const mix = clamp((this.speed / H - WALK_V) / (RUN_V - WALK_V), 0, 1)
    const sf = clamp(this.speed / (WALK_V * H), 0, 1)
    const L = lerp(0.27, 0.42, mix) * (0.45 + 0.55 * sf)
    const beta = lerp(0.6, 0.36, mix)
    this.phase += dist / H / (2 * L)
    const half = beta * L
    const lift = lerp(0.065, 0.2, mix) * (0.5 + 0.5 * sf)
    const heel = lerp(0.04, 0.06, mix)

    const p = STAND.slice()
    const fx = [0, 0], fy = [0, 0], ft = [0, 0]
    for (let i = 0; i < 2; i++) {
      const ph = frac(this.phase + i * 0.5)
      const stance = ph < beta
      const foot = this.feet[i]
      if (stance && !foot.stance) {
        foot.stance = true
        foot.plant = this.relX + foot.x * this.dir * H
      } else if (!stance && foot.stance) {
        foot.stance = false
        foot.liftX = foot.x
        foot.liftY = foot.y
        foot.liftT = foot.toe
      }
      if (stance) {
        const u = ph / beta
        foot.x = ((foot.plant - this.relX) * this.dir) / H
        let y = 0
        if (u > 0.72 && sf > 0.2) {
          const k = (u - 0.72) / 0.28
          y = heel * k * k * sf
        }
        foot.y = y
        foot.toe = -Math.asin(clamp(y / FOOT, 0, 0.9))
      } else {
        const u = (ph - beta) / (1 - beta)
        const ux = Math.pow(u, lerp(1, 1.8, mix))
        foot.x = lerp(foot.liftX, half, 0.5 - 0.5 * Math.cos(Math.PI * ux))
        foot.y = foot.liftY * (1 - u) * (1 - u) + lift * Math.sin(Math.PI * Math.pow(u, lerp(1, 0.75, mix)))
        foot.toe = foot.liftT * (1 - u) * (1 - u) + 0.14 * Math.sin(Math.PI * u) * (1 - mix)
      }
      fx[i] = foot.x; fy[i] = foot.y; ft[i] = foot.toe
    }
    // hauteur du bassin : nominale + rebond, limitée par l'allonge des jambes d'appui
    const c = lerp(0.3, 0.43, mix)
    let hy = lerp(0.425, 0.415, mix) + lerp(0.008, 0.022, mix) * sf * Math.cos(4 * Math.PI * (this.phase - c))
    for (let i = 0; i < 2; i++) {
      if (!this.feet[i].stance) continue
      const reach = (THIGH + SHIN) * 0.985
      hy = Math.min(hy, Math.sqrt(Math.max(0, reach * reach - fx[i] * fx[i])) + fy[i])
    }
    p[HX] = 0
    p[HY] = hy
    const accLean = clamp((this.accel / H) * 0.05, -0.1, 0.12)
    p[LEAN] = lerp(0.07, 0.28, mix) * (0.35 + 0.65 * sf) + accLean
    p[BEND] = lerp(0.02, -0.02, mix)
    p[NECK] = lerp(0.05, -0.06, mix)
    p[F0X] = fx[0]; p[F0Y] = fy[0]; p[F1X] = fx[1]; p[F1Y] = fy[1]
    p[T0] = ft[0]; p[T1] = ft[1]
    const amp = lerp(0.42, 0.73, mix) * (0.35 + 0.65 * sf)
    for (let i = 0; i < 2; i++) {
      const fwd = -clamp(fx[i] / Math.max(half, 0.05), -1, 1)
      const ang = 0.1 + amp * fwd * (fwd < 0 ? lerp(1, 1.45, mix) : 1)
      const bend = lerp(0.28, 1.48, mix) + 0.25 * Math.max(0, fwd) * (1 - mix) - 0.25 * mix * Math.max(0, -fwd)
      const h = armFK(p, ang, bend)
      p[i ? H1X : H0X] = h[0]
      p[i ? H1Y : H0Y] = h[1]
    }
    p[FI0] = p[FI1] = mix

    if (this.speed === 0 && remaining <= 0.01 * H && this.t > 0.1) {
      this.setState('idle', 0.3, true)
    }
    return p
  }

  // ---------- Saut ----------
  private updCrouch(): Pose {
    const hop = this.crouchHop!
    const d = 0.22
    if (this.t >= d) {
      this.airHop = hop
      this.vx = hop.vx * this.H * hop.dir
      this.vy = -hop.vy0 * this.H
      this.thrown = false
      this.float = hop.float
      this.bounced = false
      this.pending = null
      this.forced = null
      this.setState('air', 0.16)
      this.pivot = { x: 0, y: 0.5 }
    }
    return CROUCH
  }

  private updAir(dt: number): Pose {
    const H = this.H
    // physique à pas fixe (comme la planification)
    this.integrateAir(dt)
    if (this.state !== 'air') return this.cur
    // rotation : se redresse en vol
    if (this.thrown) {
      const target = Math.round(this.phi / (2 * Math.PI)) * 2 * Math.PI
      this.omega += (-(this.phi - target) * 70 - this.omega * 13) * dt
      this.phi += this.omega * dt
      // il se tourne dans le sens du vol (en passant par la face)
      if (Math.abs(this.vx) > 1.2 * H) {
        const want = this.vx > 0 ? 1 : -1
        this.f = clamp(this.f + (want - this.f) * Math.min(1, dt * 7), -1, 1)
        if (Math.abs(want - this.f) < 0.02) this.f = want
      }
    } else {
      this.phi *= Math.exp(-dt * 20)
    }
    const vyH = this.vy / H
    if (this.airHop?.type === 'grab') return AIR_GRAB
    if (this.thrown) {
      const tt = this.clock
      const flail = P({
        hip: [0, 0.44],
        lean: 0.05 + 0.08 * Math.sin(tt * 5),
        neck: 0.1,
        f0: [0.11 * Math.sin(tt * 9), 0.12 + 0.07 * Math.cos(tt * 9)],
        f1: [0.11 * Math.sin(tt * 9 + Math.PI), 0.12 + 0.07 * Math.cos(tt * 9 + Math.PI)],
        t0: -0.3,
        t1: -0.3,
        a0: [2.3 + 0.5 * Math.sin(tt * 8), 0.5],
        a1: [2.0 + 0.5 * Math.sin(tt * 8 + 2), 0.5],
      })
      const ready = clamp((vyH - 2) / 5, 0, 1) * 0.8
      return mixPose(flail, AIR_DOWN, ready)
    }
    const m = smooth((vyH + 1) / 5)
    return mixPose(AIR_UP, AIR_DOWN, m)
  }

  private integrateAir(dt: number) {
    const H = this.H
    const W = this.world.width
    let left = dt
    while (left > 1e-6 && this.state === 'air') {
      const d = Math.min(DT, left)
      left -= d
      const prevY = this.root.y
      const vyUp = -this.vy / H
      const g = (this.thrown ? G : gravityAt(vyUp, this.float)) * H
      this.vy += g * d
      if (this.thrown) this.vx -= this.vx * 0.35 * d
      this.root.x += this.vx * d
      this.root.y += this.vy * d
      // accroche au coin visé, au sommet de la montée
      const hop = this.airHop
      if (hop?.type === 'grab') {
        const w = this.winById(hop.winId!)
        if (w && this.vy >= -0.4 * H && this.root.y - HANDS_UP * H <= w.y + 0.25 * H) {
          this.startHang(hop)
          return
        }
      }
      if (this.thrown) {
        const m = 0.25 * H
        if (this.root.x < m && this.vx < 0) { this.root.x = m; this.vx *= -0.45 }
        if (this.root.x > W - m && this.vx > 0) { this.root.x = W - m; this.vx *= -0.45 }
        if (this.root.y - 1.0 * H < 0 && this.vy < 0) { this.root.y = 1.0 * H; this.vy *= -0.3 }
      }
      if (this.vy > 0) {
        let best: Surface | null = null
        for (const s of this.surfaces()) {
          if (prevY <= s.y + 0.5 && this.root.y >= s.y && this.root.x >= s.x0 && this.root.x <= s.x1) {
            if (!best || s.y < best.y) best = s
          }
        }
        if (best) this.touchDown(best)
      }
    }
    if (this.state === 'air') this.anchor = { x: this.root.x, y: this.root.y - (0.5 + LIFT0) * H }
  }

  private touchDown(s: Surface) {
    const H = this.H
    const vyH = this.vy / H
    const vxH = this.vx / H
    if (this.thrown) {
      if (vyH > 13 && !this.bounced) {
        this.bounced = true
        this.pending = this.forced ?? this.chooseLanding(vyH, vxH)
        this.vy *= -0.25
        this.vx *= 0.6
        this.root.y = s.y - 0.5
        return
      }
    }
    const type: Landing = this.thrown ? this.pending ?? this.forced ?? this.chooseLanding(vyH, vxH) : 'light'
    this.surfId = s.id
    this.root.y = s.y
    this.relX = this.root.x - s.base
    this.pivot = { x: 0, y: 0.5 }
    this.anchor = { x: this.root.x, y: this.root.y - (0.5 + LIFT0) * H }
    this.landType = type
    this.lastLanding = type
    const scale = this.thrown ? vyH / 6.5 : clamp(vyH / 6.5, 0.4, 1.3)
    this.landKeyset = landKeys(type, scale)
    if (type === 'roll') {
      this.rollDir = vxH >= 0 ? 1 : -1
      if (Math.sign(this.f) !== this.rollDir) this.f = this.rollDir
      this.dir = this.rollDir as 1 | -1
      this.rollDist = clamp(Math.abs(vxH) * 0.28, 0.7, 1.6) * H
      this.rollStart = this.relX
    } else {
      const d = this.f >= 0 ? 1 : -1
      this.f = d
      this.dir = d
    }
    this.vx = 0
    this.vy = 0
    this.airHop = null
    this.setState('land', type === 'light' ? 0.07 : 0.06)
    if (type === 'heavy') this.sign('@')
  }

  private chooseLanding(vyH: number, vxH: number): Landing {
    if (vyH < 6.5) return 'light'
    if (Math.abs(vxH) > 3.5) return 'roll'
    return this.rng() < 0.25 ? 'hero' : 'heavy'
  }

  private updLand(dt: number): Pose {
    const ks = this.landKeyset!
    const H = this.H
    this.phi *= Math.exp(-dt * 22)
    const s = this.surf(this.surfId)
    if (this.landType === 'roll' && s) {
      const u = smooth(clamp(this.t / 0.62, 0, 1))
      const [a, b] = this.range(s)
      this.relX = clamp(this.rollStart + this.rollDir * this.rollDist * u, a - s.base, b - s.base)
      this.root = { x: s.base + this.relX, y: s.y }
    }
    let p = sampleKeys(ks.keys, this.t)
    p[F0Y] = Math.max(0, p[F0Y])
    p[F1Y] = Math.max(0, p[F1Y])
    if (this.landType === 'heavy' && this.t > 0.15 && this.t < 1.0) {
      p[LOOK] += 0.03 * Math.sin(this.t * 9) * (1 - this.t)
    }
    if (this.t >= ks.dur) {
      if (ks.shift && s) {
        const nx = this.root.x + ks.shift * this.dir * H
        this.relX = nx - s.base
        this.moveFrame(nx, s.y)
        p = shiftPose(p, -ks.shift, 0)
      }
      this.setState('idle', 0.05)
      this.landType = null
      return p
    }
    return p
  }

  // ---------- Tenu ----------
  private updHeld(dt: number): Pose {
    const H = this.H
    // l'écart de prise se résorbe : le point saisi rejoint le curseur
    this.grabOffset.x *= Math.exp(-dt * 18)
    this.grabOffset.y *= Math.exp(-dt * 18)
    const nv = (this.cursor.x - this.lastCursor.x) / Math.max(dt, 1e-4)
    this.lastCursor = { ...this.cursor }
    const pv = this.cvx
    this.cvx += (nv - this.cvx) * (1 - Math.exp(-dt * 25))
    this.cax += ((this.cvx - pv) / Math.max(dt, 1e-4) - this.cax) * (1 - Math.exp(-dt * 20))
    // le point saisi suit la pose affichée (même os, même fraction)
    const ls = this.localSegments()[this.grabSeg]
    if (ls) this.pivot = { x: lerp(ls[0].x, ls[1].x, this.grabU), y: lerp(ls[0].y, ls[1].y, this.grabU) }
    this.anchor = { x: this.cursor.x + this.grabOffset.x, y: this.cursor.y + this.grabOffset.y }
    // pendule : le centre du corps pend sous le point tenu
    const com = { x: 0, y: 0.52 }
    const cx = (com.x - this.pivot.x) * H
    const cy = -(com.y - this.pivot.y) * H
    const Lp = Math.max(0.25 * H, Math.hypot(cx, cy))
    const rest = Math.PI / 2 - Math.atan2(cy, cx)
    let th = this.phi - rest
    th = Math.atan2(Math.sin(th), Math.cos(th))
    const ax = clamp(this.cax, -45 * H, 45 * H)
    // butée douce : le corps ne monte jamais au-dessus de l'horizontale
    const stop = Math.abs(th) > 1.2 ? -(th - Math.sign(th) * 1.2) * 60 : 0
    const acc = (-G * H * Math.sin(th) + ax * Math.cos(th)) / Lp + stop - this.omega * 3.2
    this.omega = clamp(this.omega + acc * dt, -14, 14)
    this.phi += this.omega * dt
    this.lastHeldSign += dt
    if (this.lastHeldSign > 2.4) {
      this.lastHeldSign = 0
      this.sign('!')
    }
    const inv = Math.abs(Math.atan2(Math.sin(rest), Math.cos(rest))) > Math.PI / 2
    const tt = this.clock
    const kick = 10.5
    return P({
      hip: [0, 0.44],
      lean: -0.04 + 0.05 * Math.sin(tt * 3.1),
      bend: 0.02,
      neck: inv ? -0.25 : 0.12,
      f0: [0.09 * Math.sin(tt * kick), 0.07 + 0.06 * Math.cos(tt * kick)],
      f1: [0.09 * Math.sin(tt * kick + Math.PI), 0.07 + 0.06 * Math.cos(tt * kick + Math.PI)],
      t0: -0.5,
      t1: -0.5,
      a0: inv ? [2.7 + 0.25 * Math.sin(tt * 6), 0.2] : [1.6 + 0.45 * Math.sin(tt * 7), 0.7],
      a1: inv ? [3.0 + 0.25 * Math.sin(tt * 6 + 1.4), 0.2] : [1.9 + 0.45 * Math.sin(tt * 7 + 1.9), 0.7],
    })
  }

  // ---------- Coin, suspension, escalade, rétablissement ----------
  private cornerOf(): V | null {
    const w = this.winById(this.edgeWin)
    if (!w) return null
    return { x: this.edgeSide === 0 ? w.x : w.x + w.w, y: w.y }
  }

  private startHang(hop: Hop) {
    this.edgeWin = hop.winId!
    this.edgeSide = hop.side!
    const c = this.cornerOf()!
    const vx = this.vx
    this.moveFrame(c.x, c.y)
    this.pivot = { x: 0.035 * this.dir, y: 0 }
    const ps = this.pivS(this.pivot)
    this.anchor = { x: c.x + ps.x, y: c.y + ps.y }
    this.phi = 0
    this.omega = -vx / (0.6 * this.H) * 0.8
    this.hangT = 0
    this.setState('hang', 0.14)
  }

  private updHang(dt: number): Pose {
    const H = this.H
    const c = this.cornerOf()
    if (!c) return this.cur
    this.root = c
    const ps = this.pivS(this.pivot)
    this.anchor = { x: c.x + ps.x, y: c.y + ps.y }
    const L = 0.6 * H
    const acc = (-G * H * Math.sin(this.phi)) / L - this.omega * 1.1
    this.omega += acc * dt
    this.phi += this.omega * dt
    this.hangT += dt
    if (this.hangT >= 2.5) {
      this.setState('pullup', 0.12)
      return HANG
    }
    const p = HANG.slice()
    const tt = this.clock
    p[F0X] += 0.02 * Math.sin(tt * 2.1)
    p[F1X] += 0.02 * Math.sin(tt * 2.1 + 1)
    return p
  }

  private updClimb(dt: number): Pose {
    const H = this.H
    const w = this.winById(this.edgeWin)
    const s = this.surf(this.surfId)
    if (!w || !s) return this.cur
    const wallX = this.edgeSide === 0 ? w.x : w.x + w.w
    const started = this.t > 0.3
    if (started) this.climbUp += 0.55 * H * dt
    const D = 0.36
    this.climbPhase = this.climbUp / H / D
    const baseY = s.y - this.climbUp
    this.root = { x: wallX, y: baseY }
    // arrivée : les mains atteignent le haut de la fenêtre
    if (baseY - (HANDS_UP + 0.02) * H <= w.y) {
      this.moveFrame(wallX, w.y)
      this.pivot = { x: 0, y: 0 }
      this.anchor = { x: wallX, y: w.y - LIFT0 * H }
      this.setState('pullup', 0.25)
      return HANG
    }
    const beta = 0.72
    const A = D * beta
    const limb = (ph: number) => {
      const u = frac(ph)
      if (u < beta) return A * (0.5 - u / beta)
      const v = (u - beta) / (1 - beta)
      return -A / 2 + A * (0.5 - 0.5 * Math.cos(Math.PI * v))
    }
    const lift = (ph: number) => {
      const u = frac(ph)
      return u < beta ? 0 : Math.sin(Math.PI * (u - beta) / (1 - beta))
    }
    const ph = this.climbPhase
    const p = P({
      hip: [-0.21, 0.52 + 0.01 * Math.sin(ph * 4 * Math.PI)],
      lean: 0.12,
      bend: 0.02,
      neck: -0.12,
      f0: [-0.06 - 0.03 * lift(ph), 0.23 + limb(ph)],
      f1: [-0.06 - 0.03 * lift(ph + 0.5), 0.23 + limb(ph + 0.5)],
      t0: 0.6,
      t1: 0.6,
      h0: [-0.015 - 0.04 * lift(ph + 0.5), 0.93 + limb(ph + 0.5)],
      h1: [-0.015 - 0.04 * lift(ph), 0.93 + limb(ph)],
    })
    return p
  }

  private updPull(dt: number): Pose {
    const H = this.H
    const c = this.cornerOf()
    if (!c) return this.cur
    this.root = c
    this.phi *= Math.exp(-dt * 9)
    const ps = this.pivS(this.pivot)
    this.anchor = { x: c.x + ps.x, y: c.y + ps.y }
    const p = sampleKeys(PULL_KEYS, this.t)
    if (this.t >= 1.15) {
      const w = this.winById(this.edgeWin)!
      this.surfId = w.id
      const nx = c.x + PULL_SHIFT * this.dir * H
      this.relX = nx - w.x
      this.phi = 0
      this.moveFrame(nx, w.y)
      this.pivot = { x: 0, y: 0.5 }
      this.setState('idle', 0.05)
      return STAND
    }
    return p
  }

  // ---------- Planification ----------
  private plan(S: Surface, g: { surf: string; x: number }): Hop | null {
    const all = this.surfaces()
    const T = all.find((s) => s.id === g.surf)
    if (!T) return null
    // recherche en largeur (3 sauts au plus)
    interface Node { s: Surface; x: number; first: Hop | null; depth: number }
    const seen = new Set<string>([S.id])
    const queue: Node[] = [{ s: S, x: this.root.x, first: null, depth: 0 }]
    while (queue.length) {
      const n = queue.shift()!
      if (n.depth >= 3) continue
      for (const o of all) {
        if (seen.has(o.id)) continue
        const want = o.id === T.id ? g.x : (o.x0 + o.x1) / 2
        const hop = this.hop(n.s, o, n.x, want)
        if (!hop) continue
        const first = n.first ?? hop
        if (o.id === T.id) return first
        seen.add(o.id)
        queue.push({ s: o, x: hop.landX ?? (o.x0 + o.x1) / 2, first, depth: n.depth + 1 })
      }
    }
    return null
  }

  private hop(S: Surface, T: Surface, fromX: number, wantX: number): Hop | null {
    const H = this.H
    const [sa, sb] = this.range(S)
    const [ta, tb] = this.range(T)
    const dyH = (T.y - S.y) / H // + : T plus bas
    const cands: { hop: Hop; cost: number }[] = []
    const add = (hop: Hop, land: number) => cands.push({ hop, cost: Math.abs(hop.startX - fromX) + Math.abs(land - wantX) * 0.5 })

    if (dyH > -1.35 && tb - ta > 0.1 * H) {
      const rise = Math.max(0, -dyH)
      const apex = clamp(rise + (dyH > 0.1 ? 0.3 : 0.38), 0.3, JUMP_MAX)
      const vy0 = vyForApex(apex, true)
      const tf = flightTime(vy0, dyH, true)
      const reach = JUMP_VX * tf * H
      if (dyH > 0.1) {
        // vers le bas : quitter S par un bord
        for (const dir of [1, -1] as const) {
          const e = dir > 0 ? S.x1 : S.x0
          const start = clamp(e - dir * 0.18 * H, sa, sb)
          let lo: number, hi: number
          if (dir > 0) { lo = Math.max(ta, e + 0.35 * H); hi = Math.min(tb, start + reach) }
          else { lo = Math.max(ta, start - reach); hi = Math.min(tb, e - 0.35 * H) }
          if (lo > hi) continue
          const land = clamp(wantX, lo, hi)
          const vx = Math.abs(land - start) / H / tf
          // il doit avoir dépassé le bord quand il repasse à la hauteur de S
          const back = flightTime(vy0, 0, true)
          if ((start + dir * vx * back * H - e) * dir < 0.04 * H) continue
          if (vx > JUMP_VX) continue
          add({ type: 'jump', surf: T.id, startX: start, dir, vx, vy0, float: true, landX: land }, land)
        }
      } else {
        // vers le haut ou au même niveau
        const oa = Math.max(sa, ta), ob = Math.min(sb, tb)
        if (oa <= ob && dyH < -0.15) {
          // il traverse la fenêtre par-dessous (plateforme à sens unique)
          const start = clamp(fromX, oa, ob)
          const land = clamp(wantX, Math.max(ta, start - reach), Math.min(tb, start + reach))
          const dir = land >= start ? 1 : -1
          const vx = Math.abs(land - start) / H / tf
          add({ type: 'jump', surf: T.id, startX: start, dir, vx, vy0, float: true, landX: land }, land)
        } else {
          const dir: 1 | -1 = (T.x0 + T.x1) / 2 > (S.x0 + S.x1) / 2 ? 1 : -1
          const start = dir > 0 ? clamp(T.x0 - 0.1 * H, sa, sb) : clamp(T.x1 + 0.1 * H, sa, sb)
          const land = dir > 0 ? clamp(Math.max(wantX, T.x0 + 0.4 * H), ta, Math.min(tb, start + reach)) : clamp(Math.min(wantX, T.x1 - 0.4 * H), Math.max(ta, start - reach), tb)
          const vx = ((land - start) * dir) / H / tf
          if (vx >= 0 && vx <= JUMP_VX && land >= ta && land <= tb) add({ type: 'jump', surf: T.id, startX: start, dir, vx, vy0, float: true, landX: land }, land)
        }
      }
    }
    if (T.win && dyH < -1.2) {
      const rise = -dyH
      // accroche à un coin
      if (rise <= JUMP_MAX + HANDS_UP - 0.05) {
        for (const side of [0, 1] as const) {
          const dir: 1 | -1 = side === 0 ? 1 : -1
          const cx = side === 0 ? T.x0 : T.x1
          const start = cx - dir * 0.2 * H
          if (start < sa - 0.02 * H || start > sb + 0.02 * H) continue
          const apex = clamp(rise - HANDS_UP + 0.12, 0.3, JUMP_MAX)
          const vy0 = vyForApex(apex, true)
          const ta2 = riseOf(vy0, true).t
          const vx = (0.12 * H) / H / ta2
          add({ type: 'grab', surf: T.id, startX: clamp(start, sa, sb), dir, vx, vy0, float: true, winId: T.id, side, landX: cx + dir * PULL_SHIFT * H }, cx)
        }
      }
      // escalade du côté de la fenêtre
      const w = T.win
      if (w.y + w.h >= S.y - 0.85 * H) {
        for (const side of [0, 1] as const) {
          const dir: 1 | -1 = side === 0 ? 1 : -1
          const wx = side === 0 ? w.x : w.x + w.w
          const start = wx - dir * 0.21 * H
          if (start < sa || start > sb) continue
          add({ type: 'climb', surf: T.id, startX: start, dir, vx: 0, vy0: 0, float: false, winId: w.id, side, landX: wx + dir * PULL_SHIFT * H }, wx)
        }
      }
    }
    if (!cands.length) return null
    // préférence : sauter, puis s'accrocher, puis grimper
    const rank = { jump: 0, grab: 1, climb: 2 }
    cands.sort((a, b) => rank[a.hop.type] - rank[b.hop.type] || a.cost - b.cost)
    return cands[0].hop
  }

  // ---------- Squelette ----------
  private compose() {
    const H = this.H
    const p = this.cur
    const f = this.f
    const af = Math.abs(f)
    const sp = spine(p)
    const pt = (v: V): V => ({ x: v.x * f, y: v.y })
    const lat = (v: V, side: number, w: number): V => ({ x: v.x * f + (1 - af) * side * w, y: v.y })
    const legs: V[][] = []
    const arms: V[][] = []
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      const fx = p[i ? F1X : F0X], fy = p[i ? F1Y : F0Y]
      const k = ik(sp.hip.x, sp.hip.y, fx, fy, THIGH, SHIN, 1)
      const ta = p[i ? T1 : T0]
      legs.push([
        lat(sp.hip, side, 0.04),
        lat({ x: k.jx, y: k.jy }, side, 0.046),
        lat({ x: k.ex, y: k.ey }, side, 0.052),
        lat({ x: k.ex + FOOT * Math.cos(ta), y: k.ey + FOOT * Math.sin(ta) }, side, 0.052),
      ])
      const hx = p[i ? H1X : H0X], hy = p[i ? H1Y : H0Y]
      const a = ik(sp.sh.x, sp.sh.y, hx, hy, ARM, FORE, -1)
      const fdx = a.ex - a.jx, fdy = a.ey - a.jy
      const fl = Math.hypot(fdx, fdy) || 1
      const ca = Math.cos(0.25), sa = Math.sin(0.25)
      const tdx = (fdx * ca - fdy * sa) / fl, tdy = (fdx * sa + fdy * ca) / fl
      arms.push([
        lat(sp.sh, side, 0.072),
        lat({ x: a.jx, y: a.jy }, side, 0.088),
        lat({ x: a.ex, y: a.ey }, side, 0.098),
        lat({ x: a.ex + HAND * tdx, y: a.ey + HAND * tdy }, side, 0.1),
      ])
    }
    const local = { body: [pt(sp.hip), pt(sp.mid), pt(sp.sh), pt(sp.nk)], head: pt(sp.head), legs, arms }
    this.local = local

    // repère écran
    if (this.state !== 'held' && this.state !== 'air' && this.state !== 'hang' && this.state !== 'pullup') {
      const ps = this.pivS(this.pivot)
      this.anchor = { x: this.root.x + ps.x, y: this.root.y + ps.y }
    }
    let rollAng = 0
    let rollPiv: V | null = null
    if (this.state === 'land' && this.landType === 'roll') {
      rollAng = this.rollDir * 2 * Math.PI * smooth((this.t - 0.1) / 0.45)
      rollPiv = { x: 0.13 * f, y: 0.26 }
    }
    const piv = rollPiv ?? this.pivot
    const ps = this.pivS(piv)
    const anc = rollPiv ? { x: this.root.x + ps.x, y: this.root.y + ps.y } : this.anchor
    const ang = this.phi + rollAng
    const c = Math.cos(ang), s = Math.sin(ang)
    const tr = (v: V): V => {
      const dx = v.x * H - ps.x
      const dy = -(v.y + LIFT0) * H - ps.y
      return { x: anc.x + dx * c - dy * s, y: anc.y + dx * s + dy * c }
    }
    const sk: Skel = {
      body: local.body.map(tr),
      head: tr(local.head),
      headR: HEAD_R * H,
      legs: local.legs.map((l) => l.map(tr)),
      arms: local.arms.map((a) => a.map(tr)),
      fist: [p[FI0], p[FI1]],
      near: f >= 0 ? 1 : 0,
    }
    // jamais sous la surface : on remonte la silhouette si besoin
    const onSurf = this.grounded() || this.state === 'land' || this.state === 'crouch'
    if (onSurf) {
      const half = Math.max(2, 0.034 * H) / 2
      let maxY = sk.head.y + sk.headR
      for (const l of sk.legs) for (const v of l) maxY = Math.max(maxY, v.y + half)
      for (const a of sk.arms) for (const v of a) maxY = Math.max(maxY, v.y + half)
      for (const v of sk.body) maxY = Math.max(maxY, v.y + half)
      let off = this.root.y - maxY
      if (!rollPiv) off = Math.min(0, off + 0.5)
      else if (this.t < 0.08 || this.t > 0.6) off = Math.min(0, off)
      if (off !== 0) {
        const mv = (v: V) => { v.y += off }
        sk.body.forEach(mv); mv(sk.head)
        sk.legs.forEach((l) => l.forEach(mv)); sk.arms.forEach((a) => a.forEach(mv))
      }
    }
    this.skel = sk
  }

  // ---------- Dessin ----------
  draw(ctx: CanvasRenderingContext2D) {
    const sk = this.skel
    if (!sk) return
    const H = this.H
    const w = Math.max(2, 0.034 * H)
    const o = Math.max(1.4, 0.022 * H)
    const ink = '#0E0F12'
    const white = 'rgba(255,255,255,0.9)'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const line = (pts: V[]) => {
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
      ctx.stroke()
    }
    const fr = 0.036 * H
    const armPts = (i: number) => (sk.fist[i] > 0.5 ? sk.arms[i].slice(0, 3) : sk.arms[i])
    const fistDot = (i: number, extra: number, color: string) => {
      if (sk.fist[i] <= 0.5) return
      const a = sk.arms[i]
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(a[2].x, a[2].y, fr + extra, 0, Math.PI * 2)
      ctx.fill()
    }
    const body = [...sk.body, sk.head]
    // 1. liseré blanc autour de toute la silhouette
    ctx.strokeStyle = white
    ctx.lineWidth = w + 2 * o
    for (let i = 0; i < 2; i++) { line(sk.legs[i]); line(armPts(i)) }
    line(body)
    ctx.fillStyle = white
    ctx.beginPath()
    ctx.arc(sk.head.x, sk.head.y, sk.headR + o, 0, Math.PI * 2)
    ctx.fill()
    fistDot(0, o, white)
    fistDot(1, o, white)
    // 2. encre, du plus loin au plus proche
    const far = 1 - sk.near
    ctx.strokeStyle = ink
    ctx.lineWidth = w
    line(armPts(far))
    fistDot(far, 0, ink)
    line(sk.legs[far])
    line(body)
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.arc(sk.head.x, sk.head.y, sk.headR, 0, Math.PI * 2)
    ctx.fill()
    for (const part of ['leg', 'arm'] as const) {
      const pts = part === 'leg' ? sk.legs[sk.near] : armPts(sk.near)
      ctx.strokeStyle = white
      ctx.lineWidth = w + o * 1.1
      line(pts)
      if (part === 'arm') fistDot(sk.near, o * 0.55, white)
      ctx.strokeStyle = ink
      ctx.lineWidth = w
      line(pts)
      if (part === 'arm') fistDot(sk.near, 0, ink)
    }
    // 3. signes au-dessus de la tête
    for (const sg of this.signs) {
      const u = sg.t / 1.3
      const alpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4
      const pop = sg.t < 0.12 ? 0.6 + 0.4 * (sg.t / 0.12) : 1
      const x = sk.head.x + 0.05 * H
      const y = sk.head.y - sk.headR - 0.22 * H - 0.45 * H * smooth(u)
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(x, y)
      ctx.scale(pop, pop)
      ctx.font = `800 ${Math.round(0.32 * H)}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 3
      ctx.strokeStyle = white
      ctx.strokeText(sg.ch, 0, 0)
      ctx.fillStyle = ink
      ctx.fillText(sg.ch, 0, 0)
      ctx.restore()
    }
  }

  info(): EngineInfo {
    const sk = this.skel
    let b: [number, number, number, number] = [0, 0, 0, 0]
    if (sk) {
      const all = [...sk.body, sk.head, ...sk.legs.flat(), ...sk.arms.flat()]
      b = [Math.min(...all.map((v) => v.x)), Math.min(...all.map((v) => v.y)) - sk.headR, Math.max(...all.map((v) => v.x)), Math.max(...all.map((v) => v.y))]
    }
    return {
      state: this.state,
      x: this.root.x,
      y: this.root.y,
      surf: this.surfId,
      facing: this.f,
      landing: this.lastLanding,
      bbox: b,
      goal: this.goal ? this.goal.surf : null,
    }
  }
}

function projSeg(x: number, y: number, a: V, b: V) {
  const dx = b.x - a.x, dy = b.y - a.y
  const l2 = dx * dx + dy * dy || 1
  const u = clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1)
  return { u, d: Math.hypot(x - (a.x + u * dx), y - (a.y + u * dy)) }
}
function distSeg(x: number, y: number, a: V, b: V) {
  return projSeg(x, y, a, b).d
}

// Mannequin de vitrine en three.js, habillé de la tenue choisie.
// Tout est construit en unités « H » : le mannequin mesure 1 (sol à 0).
// Le corps est fait de profils lissés (lofts elliptiques) et de tubes le long
// de courbes ; les vêtements reprennent ces mêmes formes, un peu plus amples.
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { COLORS, type Item, type Kind } from './data'
import { shade } from './garments'

export interface TrySelection {
  top?: Item
  outer?: Item
  bottom?: Item
  shoes?: Item
}

// ---------------------------------------------------------------- géométrie

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** Grille d'anneaux → maillage, normales lissées, orientées vers l'extérieur. */
function gridGeometry(rings: THREE.Vector3[][], centers: THREE.Vector3[], loop: boolean) {
  const rows = rings.length
  const cols = rings[0].length
  const pos = new Float32Array(rows * cols * 3)
  const uv = new Float32Array(rows * cols * 2)
  rings.forEach((ring, i) =>
    ring.forEach((p, j) => {
      const k = i * cols + j
      pos[k * 3] = p.x
      pos[k * 3 + 1] = p.y
      pos[k * 3 + 2] = p.z
      uv[k * 2] = j / (cols - 1)
      uv[k * 2 + 1] = i / (rows - 1)
    }),
  )
  const idx: number[] = []
  for (let i = 0; i < rows - 1; i++)
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j
      const b = a + cols
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const finish = () => {
    geo.computeVertexNormals()
    if (!loop) return
    const n = geo.getAttribute('normal') as THREE.BufferAttribute
    for (let i = 0; i < rows; i++) {
      const a = i * cols
      const b = a + cols - 1
      const x = n.getX(a) + n.getX(b)
      const y = n.getY(a) + n.getY(b)
      const z = n.getZ(a) + n.getZ(b)
      const l = Math.hypot(x, y, z) || 1
      n.setXYZ(a, x / l, y / l, z / l)
      n.setXYZ(b, x / l, y / l, z / l)
    }
  }
  finish()
  const m = Math.floor(rows / 2)
  const k = m * cols + Math.floor(cols / 3)
  const n = geo.getAttribute('normal') as THREE.BufferAttribute
  const out = V(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]).sub(centers[m])
  if (out.dot(V(n.getX(k), n.getY(k), n.getZ(k))) < 0) {
    for (let t = 0; t < idx.length; t += 3) {
      const s = idx[t + 1]
      idx[t + 1] = idx[t + 2]
      idx[t + 2] = s
    }
    geo.setIndex(idx)
    finish()
  }
  return geo
}

interface Ring {
  y: number
  a: number
  b: number
  z?: number
  n?: number
  /** Demi-angle de l'ouverture devant (vêtement ouvert). */
  g?: number
}

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)

/** Lisse une liste d'anneaux-clés (Catmull-Rom sur chaque paramètre). */
function smooth(keys: Ring[], sub: number): Required<Ring>[] {
  const full = keys.map((k) => ({ z: 0, n: 2, g: 0, ...k }))
  if (sub <= 1) return full
  const out: Required<Ring>[] = []
  const f = ['y', 'a', 'b', 'z', 'n', 'g'] as const
  for (let i = 0; i < full.length - 1; i++) {
    const p0 = full[Math.max(0, i - 1)]
    const p1 = full[i]
    const p2 = full[i + 1]
    const p3 = full[Math.min(full.length - 1, i + 2)]
    for (let s = 0; s < sub; s++) {
      const t = s / sub
      const r = {} as Required<Ring>
      for (const key of f) r[key] = cr(p0[key], p1[key], p2[key], p3[key], t)
      out.push(r)
    }
  }
  out.push(full[full.length - 1])
  return out
}

/** Loft d'anneaux super-elliptiques ; devant = +z. */
function loft(keys: Ring[], { seg = 64, sub = 4, open = false } = {}) {
  const rings: THREE.Vector3[][] = []
  const centers: THREE.Vector3[] = []
  for (const r of smooth(keys, sub)) {
    const ring: THREE.Vector3[] = []
    const e = 2 / r.n
    for (let j = 0; j <= seg; j++) {
      const t = open ? r.g + ((Math.PI * 2 - 2 * r.g) * j) / seg : Math.PI + (Math.PI * 2 * j) / seg
      const s = Math.sin(t)
      const c = Math.cos(t)
      ring.push(V(r.a * Math.sign(s) * Math.abs(s) ** e, r.y, r.b * Math.sign(c) * Math.abs(c) ** e + r.z))
    }
    rings.push(ring)
    centers.push(V(0, r.y, r.z))
  }
  return gridGeometry(rings, centers, !open)
}

interface TubeOpts {
  u0?: number
  u1?: number
  samples?: number
  seg?: number
  sx?: number
  sz?: number
  capStart?: boolean
  capEnd?: boolean
  capK?: number
}

const CAP = [86, 74, 60, 46, 32, 16].map((d) => (d * Math.PI) / 180)

/** Tube de rayon variable le long d'une courbe, bouts arrondis au besoin. */
function tube(curve: THREE.Curve<THREE.Vector3>, radius: (u: number) => number, o: TubeOpts = {}) {
  const { u0 = 0, u1 = 1, samples = 40, seg = 32, sx = 1, sz = 1, capStart = false, capEnd = false, capK } = o
  const frames: { p: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3; b: THREE.Vector3; r: number }[] = []
  for (let i = 0; i <= samples; i++) {
    const u = u0 + ((u1 - u0) * i) / samples
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u).normalize()
    const ref = Math.abs(t.z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1)
    const n = t.clone().cross(ref).normalize()
    const b = n.clone().cross(t).normalize()
    frames.push({ p, t, n, b, r: radius(u) })
  }
  const rings: THREE.Vector3[][] = []
  const centers: THREE.Vector3[] = []
  const k = capK ?? (sx + sz) / 2
  const add = (c: THREE.Vector3, f: (typeof frames)[number], r: number) => {
    const ring: THREE.Vector3[] = []
    for (let j = 0; j <= seg; j++) {
      const a = (Math.PI * 2 * j) / seg
      ring.push(
        c
          .clone()
          .addScaledVector(f.n, Math.cos(a) * r * sx)
          .addScaledVector(f.b, Math.sin(a) * r * sz),
      )
    }
    rings.push(ring)
    centers.push(c)
  }
  const first = frames[0]
  const last = frames[frames.length - 1]
  if (capStart) for (const a of CAP) add(first.p.clone().addScaledVector(first.t, -first.r * k * Math.sin(a)), first, first.r * Math.cos(a))
  for (const f of frames) add(f.p, f, f.r)
  if (capEnd)
    for (const a of [...CAP].reverse()) add(last.p.clone().addScaledVector(last.t, last.r * k * Math.sin(a)), last, last.r * Math.cos(a))
  return gridGeometry(rings, centers, true)
}

/** Interpolation linéaire par morceaux, puis adoucie. */
function table(pts: [number, number][]) {
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1]
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const [x0, y0] = pts[i - 1]
        const [x1, y1] = pts[i]
        let t = (x - x0) / (x1 - x0)
        t = t * t * (3 - 2 * t)
        return y0 + (y1 - y0) * t
      }
    }
    return pts[pts.length - 1][1]
  }
}

// ---------------------------------------------------------------- corps

/** Section du buste : y, demi-largeur, demi-profondeur, décalage avant, carré. */
const TORSO: Ring[] = [
  { y: 0.452, a: 0.012, b: 0.01, z: -0.002 },
  { y: 0.458, a: 0.055, b: 0.045, z: -0.004 },
  { y: 0.472, a: 0.085, b: 0.064, z: -0.008, n: 2.1 },
  { y: 0.5, a: 0.1, b: 0.074, z: -0.01, n: 2.2 },
  { y: 0.54, a: 0.096, b: 0.07, z: -0.008, n: 2.2 },
  { y: 0.58, a: 0.086, b: 0.064, z: -0.004, n: 2.1 },
  { y: 0.61, a: 0.082, b: 0.062, z: 0, n: 2.1 },
  { y: 0.66, a: 0.09, b: 0.066, z: 0.004, n: 2.15 },
  { y: 0.72, a: 0.101, b: 0.072, z: 0.008, n: 2.25 },
  { y: 0.765, a: 0.108, b: 0.068, z: 0.004, n: 2.4 },
  { y: 0.795, a: 0.11, b: 0.06, z: 0, n: 2.6 },
  { y: 0.812, a: 0.098, b: 0.052, z: -0.002, n: 2.5 },
  { y: 0.824, a: 0.07, b: 0.044, z: -0.002, n: 2.2 },
  { y: 0.834, a: 0.04, b: 0.034, z: -0.002 },
  { y: 0.842, a: 0.02, b: 0.02, z: -0.002 },
]
const TORSO_DENSE = smooth(TORSO, 8)

function bodyAt(y: number): Required<Ring> {
  const d = TORSO_DENSE
  if (y <= d[0].y) return d[0]
  for (let i = 1; i < d.length; i++)
    if (y <= d[i].y) {
      const t = (y - d[i - 1].y) / (d[i].y - d[i - 1].y || 1)
      const l = (k: keyof Ring) => (d[i - 1][k] as number) + ((d[i][k] as number) - (d[i - 1][k] as number)) * t
      return { y, a: l('a'), b: l('b'), z: l('z'), n: l('n'), g: 0 }
    }
  return d[d.length - 1]
}

// Bras droit (x > 0) : épaule 0,812, coude 0,63, poignet 0,485.
const ARM = new THREE.CatmullRomCurve3(
  [V(0.097, 0.782, -0.002), V(0.122, 0.71, -0.008), V(0.137, 0.63, -0.012), V(0.145, 0.555, 0), V(0.15, 0.487, 0.012)],
  false,
  'centripetal',
)
const armR = table([
  [0, 0.034],
  [0.15, 0.031],
  [0.38, 0.026],
  [0.5, 0.0235],
  [0.62, 0.025],
  [0.85, 0.021],
  [1, 0.0185],
])
const HAND = new THREE.CatmullRomCurve3([V(0.151, 0.49, 0.013), V(0.153, 0.45, 0.018), V(0.151, 0.398, 0.022)])
const handR = table([
  [0, 0.019],
  [0.4, 0.026],
  [0.8, 0.022],
  [1, 0.015],
])
// Jambe droite : hanche 0,50, genou 0,285, cheville 0,05.
const LEG = new THREE.CatmullRomCurve3(
  [V(0.05, 0.505, -0.002), V(0.055, 0.42, 0.004), V(0.058, 0.285, 0.006), V(0.06, 0.17, -0.006), V(0.062, 0.04, -0.004)],
  false,
  'centripetal',
)
const legR = table([
  [0, 0.052],
  [0.1, 0.053],
  [0.27, 0.047],
  [0.5, 0.034],
  [0.6, 0.035],
  [0.7, 0.036],
  [0.86, 0.026],
  [1, 0.021],
])

function uAtY(curve: THREE.Curve<THREE.Vector3>, y: number) {
  for (let i = 0; i <= 200; i++) if (curve.getPointAt(i / 200).y <= y) return i / 200
  return 1
}

// ---------------------------------------------------------------- matières

type Bag = { geos: THREE.BufferGeometry[]; mats: THREE.Material[] }

function fabric(bag: Bag, hex: string, kind?: Kind) {
  const leather = kind === 'boots' || kind === 'derbies'
  const tech = kind === 'parka' || kind === 'coupe-vent' || kind === 'bomber' || kind === 'running'
  if (tech) {
    const t = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62 })
    bag.mats.push(t)
    return t
  }
  const m = new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: leather ? 0.42 : tech ? 0.55 : 0.86,
    sheen: leather || tech ? 0 : 0.55,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(shade(hex, 0.45)),
    clearcoat: leather ? 0.25 : 0,
    clearcoatRoughness: 0.5,
  })
  bag.mats.push(m)
  return m
}

function lining(bag: Bag, hex: string) {
  const m = new THREE.MeshStandardMaterial({ color: shade(hex, -0.4), roughness: 0.95, side: THREE.BackSide })
  bag.mats.push(m)
  return m
}

// ---------------------------------------------------------------- vêtements

interface Sides {
  center: THREE.Group
  right: THREE.Group
  left: THREE.Group
}

function makeSides(parent: THREE.Group): Sides {
  const center = new THREE.Group()
  const right = new THREE.Group()
  const left = new THREE.Group()
  left.scale.x = -1
  parent.add(center, right, left)
  return { center, right, left }
}

function put(
  bag: Bag,
  target: THREE.Group | THREE.Group[],
  geo: THREE.BufferGeometry,
  front: THREE.Material,
  back?: THREE.Material,
) {
  bag.geos.push(geo)
  for (const g of Array.isArray(target) ? target : [target]) {
    const m = new THREE.Mesh(geo, front)
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
    if (back) {
      const b = new THREE.Mesh(geo, back)
      b.receiveShadow = true
      g.add(b)
    }
  }
}

function frontLine(ringAt: (y: number) => Required<Ring>, y0: number, y1: number, lift: number) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 10; i++) {
    const y = y0 + ((y1 - y0) * i) / 10
    const r = ringAt(y)
    pts.push(V(0, y, r.z + r.b + lift))
  }
  return new THREE.CatmullRomCurve3(pts)
}

function onSurface(r: Required<Ring>, t: number, lift: number) {
  return V((r.a + lift) * Math.sin(t), r.y, (r.b + lift) * Math.cos(t) + r.z)
}

function buttons(bag: Bag, group: THREE.Group, list: THREE.Vector3[], color: string, size = 0.0062) {
  const geo = new THREE.SphereGeometry(size, 12, 8)
  geo.scale(1, 1, 0.45)
  bag.geos.push(geo)
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
  bag.mats.push(mat)
  for (const p of list) {
    const m = new THREE.Mesh(geo, mat)
    m.position.copy(p)
    m.lookAt(p.clone().add(V(p.x * 2, 0, 1)))
    group.add(m)
  }
}

function hood(bag: Bag, s: Sides, hex: string, big: boolean) {
  const mat = fabric(bag, hex)
  const roll = new THREE.TorusGeometry(big ? 0.064 : 0.058, big ? 0.019 : 0.017, 18, 56)
  roll.rotateX(Math.PI / 2)
  roll.scale(1.12, 1, 0.98)
  bag.geos.push(roll)
  const ring = new THREE.Mesh(roll, mat)
  ring.position.set(0, 0.842, -0.012)
  ring.rotation.x = -0.42
  ring.castShadow = true
  s.center.add(ring)
  const back = new THREE.SphereGeometry(1, 32, 20)
  back.scale(big ? 0.078 : 0.07, big ? 0.07 : 0.062, 0.03)
  bag.geos.push(back)
  const lump = new THREE.Mesh(back, mat)
  lump.position.set(0, 0.8, -0.072)
  lump.rotation.x = 0.25
  lump.castShadow = true
  s.center.add(lump)
}

function buildTop(bag: Bag, s: Sides, item: Item) {
  const hex = COLORS[item.color].hex
  const k = item.kind
  const long = k !== 'tshirt' && k !== 'polo'
  const knit = k === 'pull' || k === 'hoodie'
  const hem = k === 'chemise' ? 0.448 : k === 'hoodie' ? 0.452 : knit ? 0.456 : 0.458
  const d0 = knit ? 0.011 : 0.009
  const ringAt = (y: number): Required<Ring> => {
    const b = bodyAt(Math.max(y, 0.5))
    let d = d0 + (y < 0.6 ? (0.6 - y) * 0.1 : 0)
    if (knit && y < hem + 0.022) d -= 0.003
    return { y, a: b.a + d, b: b.b + d * 0.9, z: b.z, n: b.n, g: 0 }
  }
  const ys = [hem, hem + 0.014, hem + 0.032, 0.53, 0.57, 0.61, 0.66, 0.72, 0.765, 0.795, 0.812, 0.823]
  const keys: Ring[] = ys.map(ringAt)
  keys.push({ y: 0.831, a: 0.053, b: 0.047, z: -0.002 }, { y: 0.837, a: 0.047, b: 0.042, z: -0.002 })
  const front = fabric(bag, hex, k)
  const back = lining(bag, hex)
  put(bag, s.center, loft(keys), front, back)

  const uEnd = uAtY(ARM, long ? 0.497 : 0.692)
  const sleeve = tube(ARM, (u) => armR(u) + (long ? (knit ? 0.011 : 0.009) - (u > uEnd - 0.06 && knit ? 0.003 : 0) : 0.01 + (0.004 * u) / uEnd), {
    u1: uEnd,
    capStart: true,
    capK: 0.6,
    samples: 30,
  })
  put(bag, [s.right, s.left], sleeve, front, back)

  if (k === 'chemise' || k === 'polo') {
    const collar = loft(
      [
        { y: 0.826, a: 0.056, b: 0.05, z: -0.002, g: 0.28 },
        { y: k === 'chemise' ? 0.862 : 0.852, a: 0.047, b: 0.043, z: -0.006, g: 0.42 },
      ],
      { open: true, sub: 1, seg: 48 },
    )
    put(bag, s.center, collar, front, back)
    const yLow = k === 'chemise' ? 0.48 : 0.74
    const placket = tube(frontLine(ringAt, yLow, 0.82, 0.0005), () => 0.0045, { sx: 1.6, sz: 0.35, seg: 12, samples: 16 })
    put(bag, s.center, placket, fabric(bag, shade(hex, -0.06)))
    const bs: THREE.Vector3[] = []
    const ysB = k === 'chemise' ? [0.5, 0.56, 0.62, 0.68, 0.74, 0.8] : [0.77, 0.8]
    for (const y of ysB) bs.push(onSurface(ringAt(y), 0, 0.003))
    buttons(bag, s.center, bs, shade(hex, k === 'chemise' ? -0.12 : -0.3), 0.0048)
  }
  if (k === 'hoodie') {
    hood(bag, s, hex, false)
    const cord = new THREE.MeshStandardMaterial({ color: shade(hex, 0.35), roughness: 0.7 })
    bag.mats.push(cord)
    for (const x of [-0.022, 0.022]) {
      const r = ringAt(0.79)
      const c = new THREE.CatmullRomCurve3([V(x, 0.83, r.z + 0.05), V(x * 1.1, 0.79, r.z + r.b + 0.004), V(x * 1.15, 0.735, ringAt(0.735).z + ringAt(0.735).b + 0.003)])
      put(bag, s.center, tube(c, () => 0.003, { seg: 8, samples: 12, capEnd: true }), cord)
    }
  }
}

const OUTER_SPEC: Partial<Record<Kind, { hem: number; d: number; open: boolean; gap: [number, number][] }>> = {
  manteau: { hem: 0.3, d: 0.022, open: true, gap: [[0.3, 0.12], [0.6, 0.07], [0.66, 0.07], [0.72, 0.2], [0.8, 0.46], [0.836, 0.68]] },
  trench: { hem: 0.29, d: 0.022, open: true, gap: [[0.29, 0.2], [0.58, 0.06], [0.66, 0.06], [0.72, 0.22], [0.8, 0.5], [0.836, 0.7]] },
  blazer: { hem: 0.425, d: 0.015, open: true, gap: [[0.425, 0.34], [0.55, 0.1], [0.62, 0.04], [0.7, 0.24], [0.8, 0.56], [0.836, 0.74]] },
  parka: { hem: 0.38, d: 0.027, open: false, gap: [] },
  bomber: { hem: 0.448, d: 0.02, open: false, gap: [] },
  'coupe-vent': { hem: 0.44, d: 0.02, open: false, gap: [] },
}

function buildOuter(bag: Bag, s: Sides, item: Item) {
  const spec = OUTER_SPEC[item.kind] ?? OUTER_SPEC.bomber!
  const hex = COLORS[item.color].hex
  const k = item.kind
  const gapAt = spec.open ? table(spec.gap) : () => 0
  const banded = k === 'bomber'
  const ringAt = (y: number): Required<Ring> => {
    let d = spec.d
    if (banded && y < spec.hem + 0.025) d -= 0.005
    if (y < 0.5) {
      const b = bodyAt(0.5)
      return { y, a: b.a + d + 0.008 + (0.5 - y) * 0.09, b: b.b + (d + 0.008) * 0.92 + (0.5 - y) * 0.05, z: b.z, n: 2.2, g: gapAt(y) }
    }
    const b = bodyAt(y)
    const flare = y < 0.6 ? (0.6 - y) * 0.08 : 0
    return { y, a: b.a + d + flare, b: b.b + (d + flare) * 0.92, z: b.z, n: b.n, g: gapAt(y) }
  }
  const ys = [spec.hem]
  for (let y = spec.hem + 0.04; y < 0.47; y += 0.04) ys.push(y)
  if (banded) ys.push(spec.hem + 0.012, spec.hem + 0.03)
  ys.push(0.47, 0.5, 0.54, 0.58, 0.61, 0.66, 0.72, 0.765, 0.795, 0.812, 0.824)
  const keys: Ring[] = [...new Set(ys.filter((y) => y >= spec.hem).map((y) => +y.toFixed(4)))].sort((a, b) => a - b).map(ringAt)
  keys.push({ y: 0.836, a: 0.064, b: 0.056, z: -0.003, g: gapAt(0.836) })
  const front = fabric(bag, hex, k)
  const back = lining(bag, hex)
  put(bag, s.center, loft(keys, { open: spec.open }), front, back)

  const uEnd = uAtY(ARM, 0.492)
  const extra = k === 'parka' ? 0.022 : 0.019
  const sleeve = tube(ARM, (u) => armR(u) + extra + (u > 0.6 ? 0.002 : 0) - (banded && u > uEnd - 0.05 ? 0.005 : 0), {
    capK: 0.55,
    u1: uEnd,
    capStart: true,
    samples: 30,
  })
  put(bag, [s.right, s.left], sleeve, front, back)

  if (k === 'manteau' || k === 'trench' || k === 'coupe-vent' || k === 'bomber') {
    const tall = k === 'manteau' || k === 'trench'
    const collar = loft(
      [
        { y: 0.83, a: 0.068, b: 0.06, z: -0.004, g: tall ? 0.62 : 0.08 },
        { y: tall ? 0.856 : 0.854, a: tall ? 0.071 : 0.057, b: tall ? 0.063 : 0.052, z: -0.012, g: tall ? 1.0 : 0.12 },
      ],
      { open: true, sub: 1, seg: 48 },
    )
    put(bag, s.center, collar, front, back)
  }
  if (k === 'parka') hood(bag, s, hex, true)
  if (!spec.open) {
    const zip = tube(frontLine(ringAt, spec.hem + 0.003, 0.83, 0.001), () => 0.003, { seg: 10, samples: 20, sx: 1.2, sz: 0.5 })
    put(bag, s.center, zip, fabric(bag, shade(hex, -0.35), 'boots'))
  }
  if (k === 'trench') {
    const belt = loft(
      [0.586, 0.592, 0.604, 0.61].map((y, i) => {
        const r = ringAt(y)
        const lift = i === 0 || i === 3 ? 0.002 : 0.005
        return { y, a: r.a + lift, b: r.b + lift, z: r.z, n: r.n }
      }),
      { sub: 1 },
    )
    put(bag, s.center, belt, fabric(bag, shade(hex, -0.08), k))
  }
  const btnColor = k === 'trench' ? shade(hex, -0.55) : shade(hex, -0.3)
  const list: THREE.Vector3[] = []
  if (k === 'manteau') for (const y of [0.52, 0.58, 0.64]) list.push(onSurface(ringAt(y), -0.26, 0.002))
  if (k === 'trench') for (const y of [0.64, 0.69]) for (const t of [-0.42, 0.42]) list.push(onSurface(ringAt(y), t, 0.002))
  if (k === 'blazer') for (const y of [0.6]) list.push(onSurface(ringAt(y), -0.12, 0.002))
  if (list.length) buttons(bag, s.center, list, btnColor, 0.0068)
}

function buildBottom(bag: Bag, s: Sides, item: Item) {
  const hex = COLORS[item.color].hex
  const k = item.kind
  const short = k === 'short'
  const d = 0.007
  const keys: Ring[] = [0.447, 0.452, 0.46, 0.475, 0.5, 0.54, 0.58, 0.61, 0.628].map((y) => {
    const b = bodyAt(y)
    return { y, a: b.a + d, b: b.b + d, z: b.z, n: b.n }
  })
  const front = fabric(bag, hex, k)
  const back = lining(bag, hex)
  put(bag, s.center, loft(keys, { sub: 3 }), front, back)
  const uEnd = short ? uAtY(LEG, 0.36) : uAtY(LEG, k === 'jogging' ? 0.052 : 0.058)
  const r = (u: number) => {
    const base = legR(u)
    if (short) return base + 0.0055 + 0.014 * (u / uEnd)
    if (k === 'jogging') return Math.max(base + 0.013, u > 0.92 ? 0.028 : 0) - (u > uEnd - 0.045 ? 0.004 : 0)
    const straight = item.fit.includes('ajust') ? 0.04 : 0.045
    return Math.max(base + 0.008, u > 0.35 ? straight : 0)
  }
  put(bag, [s.right, s.left], tube(LEG, r, { u1: uEnd, capStart: true, capK: 0.5, samples: 44 }), front, back)
}

const SOLE_OUTLINE: [number, number][] = [
  [0, -0.036], [0.017, -0.032], [0.024, -0.014], [0.024, 0.02], [0.028, 0.058], [0.027, 0.09], [0.019, 0.11], [0, 0.118],
  [-0.016, 0.113], [-0.023, 0.092], [-0.024, 0.06], [-0.021, 0.02], [-0.021, -0.014], [-0.016, -0.032],
]

function buildShoes(bag: Bag, s: Sides, item?: Item) {
  for (const side of [s.right, s.left]) {
    const g = new THREE.Group()
    g.position.set(0.066, 0, 0.004)
    g.rotation.y = 0.11
    side.add(g)
    if (!item) {
      const foot = tube(new THREE.CatmullRomCurve3([V(0, 0.026, -0.028), V(0, 0.024, 0.035), V(0.004, 0.015, 0.098)]), table([[0, 0.022], [0.5, 0.027], [1, 0.02]]), {
        sz: 0.62,
        capStart: true,
        capEnd: true,
        samples: 24,
      })
      put(bag, g, foot, bodyMaterial)
      continue
    }
    const k = item.kind
    const hex = COLORS[item.color].hex
    const soleH = k === 'running' ? 0.019 : k === 'baskets' ? 0.014 : k === 'boots' ? 0.011 : 0.007
    const soleColor = k === 'running' || k === 'baskets' ? '#EFEBE4' : '#2A2421'
    const shape = new THREE.Shape()
    const pts = SOLE_OUTLINE.map(([x, z]) => new THREE.Vector2(x * (k === 'running' ? 1.06 : 1), z))
    shape.moveTo(pts[0].x, pts[0].y)
    shape.splineThru([...pts.slice(1), pts[0]])
    const sole = new THREE.ExtrudeGeometry(shape, {
      depth: soleH - 0.003,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0018,
      bevelSegments: 2,
      curveSegments: 40,
    })
    sole.rotateX(Math.PI / 2)
    sole.translate(0, soleH - 0.0015, 0)
    const soleMat = new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.7 })
    bag.mats.push(soleMat)
    put(bag, g, sole, soleMat)
    const low = k === 'derbies'
    const top = soleH + (low ? 0.017 : 0.02)
    const upper = tube(
      new THREE.CatmullRomCurve3([V(0, top, -0.026), V(0, top - 0.002, 0.03), V(0.002, soleH + 0.012, 0.082), V(0.003, soleH + 0.009, 0.102)]),
      table([[0, 0.0235], [0.35, 0.027], [0.7, 0.024], [1, low ? 0.013 : 0.016]]),
      { sz: low ? 0.6 : 0.74, capStart: true, capEnd: true, samples: 30 },
    )
    put(bag, g, upper, fabric(bag, hex, k))
    if (k === 'boots') {
      const shaft = tube(new THREE.LineCurve3(V(0, 0.02, -0.01), V(0, 0.128, -0.008)), table([[0, 0.031], [0.5, 0.028], [1, 0.0275]]), {
        samples: 10,
      })
      put(bag, g, shaft, fabric(bag, hex, k), lining(bag, hex))
    }
    if (k === 'running' || k === 'baskets') {
      const collar = tube(new THREE.LineCurve3(V(0, top - 0.01, -0.028), V(0, top + 0.012, -0.024)), () => 0.0255, { samples: 4, sz: 1.05 })
      put(bag, g, collar, fabric(bag, hex, k), lining(bag, hex))
    }
  }
}

const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#CEC8BF', roughness: 0.62, metalness: 0 })

function buildBody(group: THREE.Group, bag: Bag) {
  const s = makeSides(group)
  const torso = loft(TORSO, { sub: 6 })
  const neck = tube(new THREE.LineCurve3(V(0, 0.8, -0.008), V(0, 0.902, 0.004)), table([[0, 0.031], [0.5, 0.0275], [1, 0.0265]]), { samples: 10 })
  const prof: THREE.Vector2[] = []
  for (let i = 0; i <= 32; i++) {
    const t = (Math.PI * i) / 32
    const up = -Math.cos(t)
    prof.push(new THREE.Vector2(Math.max(1e-4, Math.sin(t) * 0.047 * (1 + 0.07 * up)), up * 0.066))
  }
  const head = new THREE.LatheGeometry(prof, 64)
  head.scale(1, 1, 1.2)
  head.rotateX(-0.12)
  head.translate(0, 0.934, 0.01)
  const arm = tube(ARM, armR, { capStart: true, capEnd: true })
  const hand = tube(HAND, handR, { sx: 0.48, capStart: true, capEnd: true, samples: 20 })
  const leg = tube(LEG, legR, { capStart: true, capEnd: true, samples: 48 })
  put(bag, s.center, torso, bodyMaterial)
  put(bag, s.center, neck, bodyMaterial)
  put(bag, s.center, head, bodyMaterial)
  for (const g of [arm, hand, leg]) put(bag, [s.right, s.left], g, bodyMaterial)
}

function radialTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(40,34,28,0.55)')
  g.addColorStop(0.45, 'rgba(40,34,28,0.22)')
  g.addColorStop(1, 'rgba(40,34,28,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function disposeBag(bag: Bag) {
  bag.geos.forEach((g) => g.dispose())
  bag.mats.forEach((m) => m.dispose())
  bag.geos = []
  bag.mats = []
}

// ---------------------------------------------------------------- composant

const ANGLES = [
  { label: 'Face', yaw: 0 },
  { label: 'Profil', yaw: Math.PI / 2 },
  { label: 'Dos', yaw: Math.PI },
]

interface Api {
  setTarget: (yaw: number) => void
  dress: (sel: TrySelection) => void
}

export function Mannequin({
  selection,
  width,
  height,
  active,
}: {
  selection: TrySelection
  width: number
  height: number
  active: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<Api | null>(null)
  const activeRef = useRef(active)
  const loopRef = useRef<{ start: () => void; stop: () => void } | null>(null)
  const selRef = useRef(selection)
  selRef.current = selection

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const canvas = document.createElement('canvas')
    canvas.className = 'vt-stage-canvas'
    host.prepend(canvas)
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.0
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#F4F2EF')
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.42

    const camera = new THREE.PerspectiveCamera(24, width / height, 0.1, 20)
    camera.position.set(0, 0.63, 2.7)
    camera.lookAt(0, 0.515, 0)

    const key = new THREE.DirectionalLight('#FFF8EF', 2.1)
    key.position.set(0.9, 3.0, 1.7)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -0.6
    key.shadow.camera.right = 0.6
    key.shadow.camera.top = 1.2
    key.shadow.camera.bottom = -0.4
    key.shadow.camera.near = 1
    key.shadow.camera.far = 6
    key.shadow.radius = 5
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.002
    const fill = new THREE.DirectionalLight('#EEF1FF', 0.55)
    fill.position.set(-1.8, 1.1, 1.4)
    const rim = new THREE.DirectionalLight('#FFFFFF', 1.1)
    rim.position.set(-0.6, 1.7, -2.2)
    scene.add(key, fill, rim)

    const bag: Bag = { geos: [], mats: [] }
    const dressBag: Bag = { geos: [], mats: [] }

    const podiumGeo = new THREE.CylinderGeometry(0.34, 0.35, 0.016, 96)
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#ECE9E4', roughness: 0.9 })
    const podium = new THREE.Mesh(podiumGeo, podiumMat)
    podium.position.y = -0.008
    podium.receiveShadow = true
    const floorGeo = new THREE.PlaneGeometry(6, 6)
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.1 })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.016
    floor.receiveShadow = true
    const blobTex = radialTexture()
    const blobGeo = new THREE.PlaneGeometry(0.42, 0.3)
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5 })
    const blob = new THREE.Mesh(blobGeo, blobMat)
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.0006
    scene.add(podium, floor)

    const turn = new THREE.Group()
    scene.add(turn)
    turn.add(blob)
    const bodyGroup = new THREE.Group()
    turn.add(bodyGroup)
    buildBody(bodyGroup, bag)
    const dressGroup = new THREE.Group()
    turn.add(dressGroup)

    const dress = (sel: TrySelection) => {
      dressGroup.clear()
      disposeBag(dressBag)
      const s = makeSides(dressGroup)
      if (sel.bottom) buildBottom(dressBag, s, sel.bottom)
      if (sel.top) buildTop(dressBag, s, sel.top)
      if (sel.outer) buildOuter(dressBag, s, sel.outer)
      buildShoes(dressBag, s, sel.shoes)
    }
    dress(selRef.current)

    // Rotation : glisser, inertie, angles fixes, rotation lente au repos.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let yaw = -0.45
    let vel = 0
    let target: number | null = null
    let dragging = false
    let lastX = 0
    let lastT = 0
    let idleSince = performance.now()
    let hold = false
    const clock = new THREE.Clock()

    const onDown = (e: PointerEvent) => {
      dragging = true
      hold = false
      target = null
      vel = 0
      lastX = e.clientX
      lastT = performance.now()
      canvas.setPointerCapture(e.pointerId)
      host.classList.add('vt-grabbing')
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const rect = canvas.getBoundingClientRect()
      const dx = (e.clientX - lastX) * (width / rect.width)
      const now = performance.now()
      const dy = dx * 0.0125
      yaw += dy
      vel = (dy / Math.max(1, now - lastT)) * 1000
      lastX = e.clientX
      lastT = now
      idleSince = now
    }
    const onUp = () => {
      if (!dragging) return
      dragging = false
      idleSince = performance.now()
      host.classList.remove('vt-grabbing')
      if (performance.now() - lastT > 80) vel = 0
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)

    const frame = () => {
      const dt = Math.min(0.05, clock.getDelta())
      const now = performance.now()
      if (!dragging) {
        if (target !== null) {
          const diff = target - yaw
          yaw += diff * Math.min(1, dt * 7)
          if (Math.abs(diff) < 0.002) {
            yaw = target
            target = null
            idleSince = now
          }
        } else if (Math.abs(vel) > 0.02) {
          yaw += vel * dt
          vel *= Math.exp(-dt * 4)
          idleSince = now
        } else if (!reduced && !hold && now - idleSince > 2500) {
          yaw += dt * 0.32
        }
      }
      turn.rotation.y = yaw
      renderer.render(scene, camera)
    }
    const start = () => {
      clock.getDelta()
      renderer.setAnimationLoop(frame)
    }
    const stop = () => renderer.setAnimationLoop(null)
    loopRef.current = { start, stop }

    apiRef.current = {
      setTarget: (want) => {
        const twoPi = Math.PI * 2
        let t = want + Math.round((yaw - want) / twoPi) * twoPi
        if (t - yaw > Math.PI) t -= twoPi
        if (yaw - t > Math.PI) t += twoPi
        target = reduced ? null : t
        if (reduced) yaw = t
        vel = 0
        hold = true
        if (!activeRef.current) frame()
      },
      dress: (sel) => {
        dress(sel)
        if (!activeRef.current) frame()
      },
    }

    frame()
    if (activeRef.current) start()

    return () => {
      stop()
      loopRef.current = null
      apiRef.current = null
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      disposeBag(dressBag)
      disposeBag(bag)
      ;[podiumGeo, floorGeo, blobGeo].forEach((g) => g.dispose())
      ;[podiumMat, floorMat, blobMat].forEach((m) => m.dispose())
      blobTex.dispose()
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [width, height])

  useEffect(() => {
    activeRef.current = active
    if (active) loopRef.current?.start()
    else loopRef.current?.stop()
  }, [active])

  const selKey = [selection.top?.id, selection.outer?.id, selection.bottom?.id, selection.shoes?.id].join('|')
  const firstKey = useRef(selKey)
  useEffect(() => {
    if (selKey === firstKey.current) return
    firstKey.current = selKey
    apiRef.current?.dress(selRef.current)
  }, [selKey])

  return (
    <div className="vt-stage" ref={hostRef} style={{ width, height }}>
      <div className="vt-stage-angles" role="group" aria-label="Angle de vue">
        {ANGLES.map((a) => (
          <button key={a.label} type="button" className="vt-angle" onClick={() => apiRef.current?.setTarget(a.yaw)}>
            {a.label}
          </button>
        ))}
      </div>
      <span className="vt-stage-hint">Glisse pour tourner</span>
      <span className="vt-stage-note">Mannequin 3D de démonstration</span>
    </div>
  )
}

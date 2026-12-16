// État de la mini-version de DualBridge : manettes simulées (d'après le mode
// démo de l'app, app/src-tauri/src/demo.rs), éclairage (d'après
// crates/dualbridge-core/src/lighting.rs) et boucle d'animation.
//
// Tout ce qui bouge à chaque image (sticks, boutons, couleur de la barre
// lumineuse) passe par le moteur et s'écrit directement dans le DOM, sans
// rendu React.

export interface Rgb {
  r: number
  g: number
  b: number
}

export type Model = 'dual_sense' | 'dual_shock4' | 'switch_pro'
export type Page = 'controllers' | 'party' | 'lighting' | 'profiles' | 'settings'

export type Effect =
  | { type: 'off' }
  | { type: 'slot_color' }
  | { type: 'static'; color: Rgb }
  | { type: 'breathing'; color: Rgb; period_ms: number; min_level: number }
  | { type: 'rainbow'; period_ms: number; saturation: number }
  | { type: 'color_cycle'; colors: Rgb[]; step_ms: number; smooth: boolean }
  | { type: 'strobe'; color: Rgb; on_ms: number; off_ms: number }
  | { type: 'battery_level'; empty: Rgb; full: Rgb }
export type EffectType = Effect['type']

export type PlayerLeds = { type: 'slot_number' | 'battery' | 'off' } | { type: 'custom'; pattern: number }
export type Brightness = 'high' | 'medium' | 'low'
export type MicLedMode = 'show_mute' | 'on' | 'pulse' | 'off'

export interface LightingConfig {
  effect: Effect
  brightness: number
  low_battery: { enabled: boolean; threshold: number; color: Rgb; period_ms: number }
  charging_indicator: boolean
  offset_by_slot: boolean
  player_leds: PlayerLeds
  player_led_brightness: Brightness
  mic_led: MicLedMode
}

export interface StickConfig {
  deadzone: number
  outer: number
  anti_deadzone: number
  curve: number
  invert_x: boolean
  invert_y: boolean
  digital: boolean
  digital_threshold: number
  diagonal_width: number
  rapid: boolean
  rapid_sensitivity: number
}

export interface Profile {
  name: string
  lighting: LightingConfig
  left_stick: StickConfig
  right_stick: StickConfig
  swap_sticks: boolean
  virtual_kind: 'xbox360' | 'none'
  games: string[]
}

export interface Pad {
  id: string
  model: Model
  modelName: string
  name: string
  transport: 'usb' | 'bluetooth'
  battery: number
  charging: 'charging' | 'discharging'
  profile: string
  touchMouse: boolean | null
  micMuted: boolean
  /** Décalage de la simulation, comme dans demo.rs. */
  simOffset: number
}

export interface Team {
  name: string
  color: Rgb
  wins: number
}

export interface Party {
  enabled: boolean
  teams: Team[]
  members: Record<string, number>
}

export interface AppState {
  page: Page
  pads: Pad[]
  /** Manettes sans fil éteintes (pour les rallumer). */
  off: Pad[]
  profiles: Profile[]
  editedProfile: string
  ownLighting: Record<string, LightingConfig>
  lightingTarget: string | null
  saver: boolean
  party: Party
  autostart: boolean
  tray: boolean
  startMinimized: boolean
  autoProfile: boolean
  mouseSpeed: number
  idleOff: number
  alerts: { low_battery: boolean; disconnect: boolean; charged: boolean; vibrate: boolean }
}

// Couleurs -------------------------------------------------------------

export function toHex(c: Rgb): string {
  const h = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase()
}

export function fromHex(s: string): Rgb {
  const v = parseInt(s.replace('#', ''), 16) || 0
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 }
}

export function scale(c: Rgb, f: number): Rgb {
  const k = Math.min(1, Math.max(0, f))
  return { r: Math.round(c.r * k), g: Math.round(c.g * k), b: Math.round(c.b * k) }
}

export function lerp(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.min(1, Math.max(0, t))
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  }
}

export function hsv(h: number, s: number, v: number): Rgb {
  const hh = (((h % 360) + 360) % 360) / 60
  const c = v * s
  const x = c * (1 - Math.abs((hh % 2) - 1))
  const m = v - c
  const [r, g, b] =
    hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x]
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) }
}

export function contrastText(hex: string): string {
  const c = fromHex(hex)
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  return lum > 150 ? '#111' : '#fff'
}

export const SLOT_COLORS: Rgb[] = [
  { r: 0, g: 64, b: 255 },
  { r: 255, g: 16, b: 16 },
  { r: 0, g: 220, b: 60 },
  { r: 255, g: 40, b: 160 },
  { r: 255, g: 120, b: 0 },
  { r: 0, g: 220, b: 220 },
  { r: 140, g: 40, b: 255 },
  { r: 255, g: 210, b: 0 },
]

export const TEAM_COLORS: Rgb[] = [
  { r: 255, g: 24, b: 24 },
  { r: 0, g: 64, b: 255 },
  { r: 0, g: 220, b: 60 },
  { r: 255, g: 190, b: 0 },
]
export const TEAM_NAMES = ['Les Rouges', 'Les Bleus', 'Les Verts', 'Les Jaunes']

export const slotColor = (slot: number) => SLOT_COLORS[(Math.max(1, slot) - 1) % SLOT_COLORS.length]

/** Une couleur poussée vers le vif, en gardant la teinte (player.ts). */
export function vivid(c: Rgb): string {
  const max = Math.max(c.r, c.g, c.b)
  const k = max < 225 ? 225 / max : 1
  return toHex({ r: Math.min(255, c.r * k), g: Math.min(255, c.g * k), b: Math.min(255, c.b * k) })
}

// Valeurs par défaut (defaults.ts) ---------------------------------------

export function defaultLighting(): LightingConfig {
  return {
    effect: { type: 'slot_color' },
    brightness: 1,
    low_battery: { enabled: true, threshold: 15, color: { r: 255, g: 0, b: 0 }, period_ms: 1500 },
    charging_indicator: false,
    offset_by_slot: false,
    player_leds: { type: 'slot_number' },
    player_led_brightness: 'medium',
    mic_led: 'show_mute',
  }
}

export function defaultStick(): StickConfig {
  return {
    deadzone: 0,
    outer: 1,
    anti_deadzone: 0,
    curve: 1,
    invert_x: false,
    invert_y: false,
    digital: false,
    digital_threshold: 0.3,
    diagonal_width: 30,
    rapid: true,
    rapid_sensitivity: 0.1,
  }
}

export function defaultProfile(name = 'Default'): Profile {
  return {
    name,
    lighting: defaultLighting(),
    left_stick: defaultStick(),
    right_stick: defaultStick(),
    swap_sticks: false,
    virtual_kind: 'xbox360',
    games: [],
  }
}

/** Les trois manettes du mode démo de l'app (demo.rs). */
export function demoPads(): Pad[] {
  return [
    { id: 'DEMO-DUALSENSE', model: 'dual_sense', modelName: 'DualSense', name: 'DualSense', transport: 'usb', battery: 75, charging: 'charging', profile: 'Default', touchMouse: false, micMuted: false, simOffset: 0 },
    { id: 'DEMO-DS4', model: 'dual_shock4', modelName: 'DualShock 4', name: 'DualShock 4', transport: 'bluetooth', battery: 15, charging: 'discharging', profile: 'Default', touchMouse: false, micMuted: false, simOffset: 1.7 },
    { id: 'DEMO-SWITCH', model: 'switch_pro', modelName: 'Pro Controller', name: 'Pro Controller', transport: 'bluetooth', battery: 70, charging: 'discharging', profile: 'Default', touchMouse: null, micMuted: false, simOffset: 3.1 },
  ]
}

export function initialState(): AppState {
  return {
    page: 'controllers',
    pads: demoPads(),
    off: [],
    profiles: [defaultProfile()],
    editedProfile: 'Default',
    ownLighting: {},
    lightingTarget: null,
    saver: false,
    party: {
      enabled: false,
      teams: TEAM_COLORS.slice(0, 2).map((color) => ({ name: '', color: { ...color }, wins: 0 })),
      members: {},
    },
    autostart: false,
    tray: true,
    startMinimized: false,
    autoProfile: true,
    mouseSpeed: 1,
    idleOff: 0,
    alerts: { low_battery: true, disconnect: true, charged: true, vibrate: true },
  }
}

export function teamName(party: Party, i: number): string {
  const t = party.teams[i]
  if (!t) return ''
  if (t.name) return t.name
  const k = TEAM_COLORS.findIndex((c) => c.r === t.color.r && c.g === t.color.g && c.b === t.color.b)
  return k >= 0 ? TEAM_NAMES[k] : `Équipe ${i + 1}`
}

export function lightingOf(s: AppState, pad: Pad): LightingConfig {
  return s.ownLighting[pad.id] ?? (s.profiles.find((p) => p.name === pad.profile) ?? s.profiles[0]).lighting
}

// Éclairage (lighting.rs) ------------------------------------------------

const phase = (time: number, period: number) => (time % Math.max(1, period)) / Math.max(1, period)
const triangleSmooth = (p: number) => 0.5 - 0.5 * Math.cos(p * Math.PI * 2)

function effectCycle(e: Effect): number {
  switch (e.type) {
    case 'breathing':
    case 'rainbow':
      return e.period_ms
    case 'color_cycle':
      return e.step_ms * e.colors.length
    case 'strobe':
      return e.on_ms + e.off_ms
    default:
      return 0
  }
}

const BLACK: Rgb = { r: 0, g: 0, b: 0 }

function effectColor(e: Effect, time: number, slot: number, battery: number, team: Rgb | null): Rgb {
  if (team) return team
  switch (e.type) {
    case 'off':
      return BLACK
    case 'slot_color':
      return slotColor(slot)
    case 'static':
      return e.color
    case 'breathing': {
      const min = Math.min(1, Math.max(0, e.min_level))
      return scale(e.color, min + (1 - min) * triangleSmooth(phase(time, e.period_ms)))
    }
    case 'rainbow':
      return hsv(phase(time, e.period_ms) * 360, e.saturation, 1)
    case 'color_cycle': {
      if (!e.colors.length) return BLACK
      const step = Math.max(1, e.step_ms)
      const i = Math.floor(time / step) % e.colors.length
      const cur = e.colors[i]
      return e.smooth ? lerp(cur, e.colors[(i + 1) % e.colors.length], (time % step) / step) : cur
    }
    case 'strobe': {
      const period = Math.max(1, e.on_ms + e.off_ms)
      return time % period < e.on_ms ? e.color : BLACK
    }
    case 'battery_level':
      return lerp(e.empty, e.full, Math.min(100, battery) / 100)
  }
}

export function renderLight(
  l: LightingConfig,
  timeMs: number,
  slot: number,
  battery: number,
  charging: 'charging' | 'discharging',
  team: Rgb | null,
): Rgb {
  let time = timeMs
  if (l.offset_by_slot) time += (effectCycle(l.effect) * ((Math.max(1, slot) - 1) % 8)) / 8
  const low = l.low_battery
  const batteryLow = low.enabled && !team && charging === 'discharging' && battery <= low.threshold
  let bar: Rgb
  if (batteryLow) {
    bar = scale(low.color, 0.15 + 0.85 * triangleSmooth(phase(time, low.period_ms)))
  } else {
    const base = effectColor(l.effect, time, slot, battery, team)
    bar = l.charging_indicator && charging === 'charging' ? scale(base, 0.3 + 0.7 * triangleSmooth(phase(time, 3000))) : base
  }
  return scale(bar, l.brightness)
}

/** Voyants joueur, bit 0 = le plus à gauche (player.ts). */
export function ledPattern(l: LightingConfig, slot: number, battery: number): number {
  const m = l.player_leds
  switch (m.type) {
    case 'slot_number':
      return slot < 1 ? 0 : [0b00100, 0b01010, 0b10101, 0b11011, 0b11111][(slot - 1) % 5]
    case 'battery':
      return (1 << Math.min(5, Math.ceil(battery / 20))) - 1
    case 'custom':
      return m.pattern & 0x1f
    default:
      return 0
  }
}

// Entrées ------------------------------------------------------------------

export interface Input {
  buttons: Set<string>
  lx: number
  ly: number
  rx: number
  ry: number
  l2: number
  r2: number
  /** Doigt sur le pavé tactile, de 0 à 1 dans chaque sens. */
  touch: [number, number] | null
}

export const neutral = (): Input => ({ buttons: new Set(), lx: 128, ly: 128, rx: 128, ry: 128, l2: 0, r2: 0, touch: null })

const axis = (v: number) => Math.round(128 + Math.min(1, Math.max(-1, v)) * 127)
const HAT: string[][] = [['dpad_up'], ['dpad_up', 'dpad_right'], ['dpad_right'], ['dpad_down', 'dpad_right'], ['dpad_down'], ['dpad_down', 'dpad_left'], ['dpad_left'], ['dpad_up', 'dpad_left']]
const FACE = ['square', 'cross', 'circle', 'triangle', null, null, null, null]
const SHOULDERS = ['l1', 'r1', null, null, 'share', 'options', null, null]

/** La manette simulée à l'instant `t` (secondes), comme `sim` dans demo.rs. */
export function simulate(model: Model, t: number, into: Input): void {
  const step = Math.floor(t / 0.4)
  const b = into.buttons
  b.clear()
  const face = FACE[step % 8]
  if (face) b.add(face)
  into.lx = axis(Math.cos(t * 1.2))
  into.ly = axis(Math.sin(t * 1.2))
  into.rx = axis(Math.sin(t * 0.8))
  into.ry = axis(Math.sin(t * 1.6) * 0.6)
  const r2 = t % 3 < 0.6 ? 255 : 0
  if (model === 'switch_pro') {
    // Le Pro Controller ne reçoit que les boutons de droite et ZR.
    into.l2 = 0
    into.r2 = r2
    into.touch = null
    return
  }
  if (Math.floor(step / 8) % 2 === 0) for (const d of HAT[step % 8]) b.add(d)
  const sh = SHOULDERS[step % 8]
  if (sh) b.add(sh)
  into.l2 = Math.round(127.5 + 127.5 * Math.sin(t * Math.PI * 2 * 0.25))
  into.r2 = r2
  if (model === 'dual_sense' && t % 8 < 0.15) b.add('mute')
  const touching = t % 4 < 2.5
  into.touch = touching ? [(960 + 800 * Math.sin(t * 0.7)) / 1920, (470 + 300 * Math.cos(t * 1.3)) / 1080] : null
}

// Moteur ---------------------------------------------------------------------

export interface MirrorHandle {
  padId: string | null
  /** L'aperçu de la page Lumière reçoit sa couleur à part. */
  ownGlow: boolean
  setInput(i: Input): void
  setGlow(hex: string, lit: number): void
  setLeds(mask: number): void
}

interface Live {
  user: Input
  sim: Input
  lastUser: number
  identifyUntil: number
  partyUntil: number
  partyColor: Rgb | null
  bar: Rgb
  pc: string
  leds: number
  pressed: string
  latSum: number
  latN: number
  latMax: number
}

export interface Preview {
  config: () => LightingConfig
  slot: () => number
  battery: () => number
  team: () => Rgb | null
  apply(hex: string, lit: number, leds: number): void
}

export interface FrameHook {
  (time: number): void
}

const USER_HOLD = 6000

export class Engine {
  state: AppState = initialState()
  root: HTMLElement | null = null
  reduced = false
  onAccent: ((c: string | null) => void) | undefined
  onMute: ((padId: string) => void) | undefined
  private live = new Map<string, Live>()
  private mirrors = new Set<MirrorHandle>()
  private previews = new Set<Preview>()
  private hooks = new Set<FrameHook>()
  private buttonListeners = new Map<string, Set<(b: Set<string>) => void>>()
  private raf = 0
  private clock = 0
  private last = 0
  private tick = 0
  private pcEls: HTMLElement[] = []
  private hitEls: HTMLElement[] = []
  private accent = ''

  private liveOf(id: string): Live {
    let l = this.live.get(id)
    if (!l) {
      l = { user: neutral(), sim: neutral(), lastUser: -Infinity, identifyUntil: 0, partyUntil: 0, partyColor: null, bar: BLACK, pc: '', leds: -1, pressed: '', latSum: 0, latN: 0, latMax: 0 }
      this.live.set(id, l)
    }
    return l
  }

  /** L'entrée affichée : celle du visiteur s'il vient de toucher la manette, sinon la simulation. */
  input(id: string): Input {
    const l = this.liveOf(id)
    return this.simulating(l) ? l.sim : l.user
  }

  private simulating(l: Live) {
    return !this.reduced && performance.now() - l.lastUser > USER_HOLD
  }

  /** Couleur de joueur actuelle (player.ts : la barre lumineuse, ravivée). */
  pc(pad: Pad): string {
    const l = this.liveOf(pad.id)
    if (!l.pc) {
      this.computeLight(pad, this.slotOf(pad))
    }
    return l.pc || toHex(slotColor(this.slotOf(pad)))
  }

  slotOf(pad: Pad): number {
    return this.state.pads.findIndex((p) => p.id === pad.id) + 1
  }

  register(m: MirrorHandle): () => void {
    this.mirrors.add(m)
    if (m.padId) {
      const l = this.liveOf(m.padId)
      m.setInput(this.input(m.padId))
      if (!m.ownGlow) {
        m.setGlow(toHex(l.bar), Math.max(l.bar.r, l.bar.g, l.bar.b) / 255)
        if (l.leds >= 0) m.setLeds(l.leds)
      }
    }
    return () => this.mirrors.delete(m)
  }

  addPreview(p: Preview): () => void {
    this.previews.add(p)
    return () => this.previews.delete(p)
  }

  addHook(h: FrameHook): () => void {
    this.hooks.add(h)
    return () => this.hooks.delete(h)
  }

  onButtons(id: string, cb: (b: Set<string>) => void): () => void {
    let set = this.buttonListeners.get(id)
    if (!set) this.buttonListeners.set(id, (set = new Set()))
    set.add(cb)
    return () => set.delete(cb)
  }

  /** Le visiteur agit sur une manette : la simulation s'arrête pour elle. */
  private touchUser(id: string): Input {
    const l = this.liveOf(id)
    if (this.simulating(l)) l.user = neutral()
    l.lastUser = performance.now()
    return l.user
  }

  press(id: string, b: string, down: boolean) {
    const i = this.touchUser(id)
    if (down) {
      i.buttons.add(b)
      if (b === 'mute') this.onMute?.(id)
    } else i.buttons.delete(b)
    this.pushInput(id)
  }

  stick(id: string, which: 'l' | 'r', x: number, y: number) {
    const i = this.touchUser(id)
    if (which === 'l') {
      i.lx = x
      i.ly = y
    } else {
      i.rx = x
      i.ry = y
    }
    this.pushInput(id)
  }

  trigger(id: string, which: 'l2' | 'r2', v: number) {
    const i = this.touchUser(id)
    i[which] = v
    this.pushInput(id)
  }

  touch(id: string, at: [number, number] | null) {
    const i = this.touchUser(id)
    i.touch = at
    this.pushInput(id)
  }

  identify(id: string) {
    this.liveOf(id).identifyUntil = performance.now() + 1400
  }

  celebrate(ids: string[], color: Rgb | null, ms = 1600) {
    const until = performance.now() + ms
    for (const id of ids) {
      const l = this.liveOf(id)
      l.partyUntil = until
      l.partyColor = color
    }
  }

  private pushInput(id: string) {
    const t0 = performance.now()
    const input = this.input(id)
    for (const m of this.mirrors) if (m.padId === id) m.setInput(input)
    this.notifyButtons(id, input)
    this.measure(id, t0)
  }

  /** Temps réellement passé entre l'entrée reçue et l'affichage mis à jour. */
  private measure(id: string, t0: number) {
    const l = this.liveOf(id)
    const d = performance.now() - t0
    l.latSum += d
    l.latN += 1
    if (d > l.latMax) l.latMax = d
    if (l.latN > 500) {
      l.latSum /= 2
      l.latN /= 2
    }
  }

  latency(id: string): { avg: number; max: number } {
    const l = this.liveOf(id)
    return { avg: l.latN ? l.latSum / l.latN : 0, max: l.latMax }
  }

  resetLatency(id: string) {
    this.liveOf(id).latMax = 0
  }

  private notifyButtons(id: string, input: Input) {
    const l = this.liveOf(id)
    const key = [...input.buttons].sort().join(' ')
    if (key === l.pressed) return
    l.pressed = key
    const set = this.buttonListeners.get(id)
    if (set) for (const cb of set) cb(input.buttons)
  }

  private computeLight(pad: Pad, slot: number): Rgb {
    const s = this.state
    const l = this.liveOf(pad.id)
    const now = performance.now()
    const config = lightingOf(s, pad)
    const teamIdx = s.party.enabled ? (s.party.members[pad.id] ?? -1) : -1
    const team = teamIdx >= 0 ? (s.party.teams[teamIdx]?.color ?? null) : null
    let bar: Rgb
    if (l.identifyUntil > now) {
      bar = Math.floor((l.identifyUntil - now) / 175) % 2 ? { r: 255, g: 255, b: 255 } : BLACK
    } else if (l.partyUntil > now) {
      const c = l.partyColor ?? hsv((now / 4) % 360, 1, 1)
      bar = Math.floor((l.partyUntil - now) / 120) % 2 ? c : scale(c, 0.15)
    } else if (s.saver) {
      bar = BLACK
    } else {
      bar = renderLight(config, this.clock, slot, pad.battery, pad.charging, team)
    }
    l.bar = bar
    if (Math.max(bar.r, bar.g, bar.b) >= 28) l.pc = vivid(bar)
    else if (!l.pc) l.pc = toHex(slotColor(slot))
    return bar
  }

  start() {
    if (this.raf) return
    this.last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(100, now - this.last)
      this.last = now
      if (!this.reduced) this.clock += dt
      this.frame(now)
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  private frame(now: number) {
    const s = this.state
    const slow = now - this.tick > 100
    if (slow) {
      this.tick = now
      if (this.root) {
        this.pcEls = Array.from(this.root.querySelectorAll<HTMLElement>('[data-pc]'))
        this.hitEls = Array.from(this.root.querySelectorAll<HTMLElement>('[data-hit]'))
      }
    }
    s.pads.forEach((pad, i) => {
      const slot = i + 1
      const l = this.liveOf(pad.id)
      // Entrées simulées.
      if (this.simulating(l)) {
        const t0 = performance.now()
        simulate(pad.model, this.clock / 1000 + pad.simOffset, l.sim)
        for (const m of this.mirrors) if (m.padId === pad.id) m.setInput(l.sim)
        this.notifyButtons(pad.id, l.sim)
        this.measure(pad.id, t0)
      }
      // Lumière.
      const bar = this.computeLight(pad, slot)
      const hex = toHex(bar)
      const lit = Math.max(bar.r, bar.g, bar.b) / 255
      const leds = ledPattern(lightingOf(s, pad), slot, pad.battery)
      for (const m of this.mirrors) {
        if (m.padId !== pad.id || m.ownGlow) continue
        m.setGlow(hex, lit)
        if (leds !== l.leds || slow) m.setLeds(leds)
      }
      l.leds = leds
    })
    for (const p of this.previews) {
      const bar = renderLight(p.config(), this.clock, p.slot(), p.battery(), 'discharging', p.team())
      p.apply(toHex(bar), Math.max(bar.r, bar.g, bar.b) / 255, ledPattern(p.config(), p.slot(), p.battery()))
    }
    for (const h of this.hooks) h(now)
    // Touches appuyées : la plaque du joueur s'allume.
    for (const el of this.hitEls) {
      const id = el.dataset.hit!
      const on = this.input(id).buttons.size > 0
      if (el.classList.contains('db-hit-on') !== on) el.classList.toggle('db-hit-on', on)
    }
    if (slow) {
      for (const el of this.pcEls) {
        const pad = s.pads.find((p) => p.id === el.dataset.pc)
        if (!pad) continue
        const pc = this.pc(pad)
        if (el.dataset.pcv !== pc) {
          el.dataset.pcv = pc
          el.style.setProperty('--pc', pc)
          el.style.setProperty('--pc-ink', contrastText(pc))
        }
      }
      // La couleur de la barre lumineuse du joueur choisi teinte la page.
      const chosen = s.pads.find((p) => p.id === s.lightingTarget) ?? s.pads[0]
      let accent = 'transparent'
      if (chosen) {
        const bar = this.liveOf(chosen.id).bar
        if (Math.max(bar.r, bar.g, bar.b) >= 28) accent = toHex(bar)
      }
      if (accent !== this.accent) {
        this.accent = accent
        this.onAccent?.(accent)
      }
    }
  }
}

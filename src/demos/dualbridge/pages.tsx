// Les cinq pages de DualBridge (Controllers, Party, Lighting, Profiles,
// Settings), réécrites en React d'après les fichiers Svelte de l'app.
import { useContext, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AppContext, EngineContext } from './context'
import { contrastText, defaultProfile, defaultStick, hsv, lightingOf, SLOT_COLORS, teamName, TEAM_COLORS, toHex } from './engine'
import type { AppState, Brightness, Effect, EffectType, LightingConfig, MicLedMode, MirrorHandle, Pad, Profile, Rgb, StickConfig } from './engine'
import { Mirror } from './Mirror'
import { ColorInput, Icon, NotHere, PageHeader, Segmented, Slider, StickTest, Toggle } from './ui'

const pcStyle = (pc: string): CSSProperties => ({ ['--pc' as string]: pc, ['--pc-ink' as string]: contrastText(pc) })
const pctF = (v: number) => `${Math.round(v * 100)} %`

// Manettes ----------------------------------------------------------------

export function ControllersPage() {
  const { s, update, toast } = useContext(AppContext)
  const wireless = s.pads.some((p) => p.transport !== 'usb')

  const powerOffAll = () => {
    const off = s.pads.filter((p) => p.transport !== 'usb')
    update((d) => {
      d.off.push(...d.pads.filter((p) => p.transport !== 'usb'))
      d.pads = d.pads.filter((p) => p.transport === 'usb')
    })
    toast(`Manettes éteintes : ${off.length}`, { label: 'Rallumer', run: () => update(reconnect) })
  }

  return (
    <section className="db-page">
      <PageHeader num={1} title="Manettes" subtitle="Chaque manette branchée a son emplacement, sa couleur et son profil.">
        <button onClick={() => toast('Appairer : pas dans cette mini-version')} title="Appairer une manette Bluetooth sans passer par les réglages de Windows">
          <Icon name="bluetooth" size={15} />
          Appairer
        </button>
        <button
          className={`db-saver${s.saver ? ' db-on' : ''}`}
          aria-pressed={s.saver}
          onClick={() => update((d) => void (d.saver = !d.saver))}
          title="Éteint les barres lumineuses pour économiser la batterie (recliquez pour les rallumer)"
        >
          <Icon name="leaf" size={15} />
          Économie
        </button>
        {wireless && (
          <button className="db-off-all" onClick={powerOffAll} title="Éteint toutes les manettes sans fil (celles branchées en USB restent allumées)">
            <Icon name="power" size={15} />
            Tout éteindre
          </button>
        )}
      </PageHeader>
      {s.pads.length === 0 ? (
        <div className="db-card db-empty">
          <h2 className="db-display">Aucune manette connectée</h2>
          <p className="db-muted">Branchez votre manette avec un câble USB, ou appairez-la en Bluetooth.</p>
          <div>
            <button className="db-primary" onClick={() => update(reconnect)}>
              Rallumer les manettes simulées
            </button>
          </div>
        </div>
      ) : (
        <div className="db-grid-2">
          {s.pads.map((p, i) => (
            <ControllerCard key={p.id} pad={p} slot={i + 1} />
          ))}
        </div>
      )}
    </section>
  )
}

function reconnect(d: AppState) {
  d.pads.push(...d.off)
  d.off = []
}

type View = 'mirror' | 'history' | 'counter'

function ControllerCard({ pad, slot }: { pad: Pad; slot: number }) {
  const { s, update, toast, compact } = useContext(AppContext)
  const engine = useContext(EngineContext)
  const [view, setView] = useState<View>('mirror')
  const [renaming, setRenaming] = useState(false)
  const [newName, setNewName] = useState('')
  const avgRef = useRef<HTMLElement>(null)
  const maxRef = useRef<HTMLSpanElement>(null)
  const toggleView = (v: View) => setView((cur) => (cur === v ? 'mirror' : v))
  const pc = engine.pc(pad)
  const battery = pad.battery
  const batteryClass = battery <= 15 && pad.charging === 'discharging' ? 'bad' : battery <= 30 ? 'warn' : 'ok'
  const charging = pad.charging === 'charging'
  const wired = pad.transport === 'usb'
  const isLast = slot >= s.pads.length
  const team = s.party.enabled ? (s.party.members[pad.id] ?? -1) : -1
  const own = !!s.ownLighting[pad.id]

  // La latence est relue deux fois par seconde, comme dans l'app.
  useEffect(() => {
    const ms = (v: number) => v.toFixed(v < 1 ? 3 : 2)
    const read = () => {
      const l = engine.latency(pad.id)
      if (avgRef.current) avgRef.current.textContent = ms(l.avg)
      if (maxRef.current) maxRef.current.textContent = `/ ${ms(l.max)} ms`
    }
    read()
    const t = window.setInterval(read, 500)
    return () => window.clearInterval(t)
  }, [engine, pad.id])

  const commitRename = () => {
    if (!renaming) return
    setRenaming(false)
    const n = newName.trim()
    if (n && n !== pad.name) update((d) => void (d.pads.find((p) => p.id === pad.id)!.name = n))
  }

  const swap = (dir: -1 | 1) =>
    update((d) => {
      const i = slot - 1
      const j = i + dir
      ;[d.pads[i], d.pads[j]] = [d.pads[j], d.pads[i]]
    })

  const powerOff = () => {
    update((d) => {
      d.off.push(d.pads[slot - 1])
      d.pads.splice(slot - 1, 1)
    })
    toast('Manettes éteintes : 1', { label: 'Rallumer', run: () => update(reconnect) })
  }

  return (
    <article className="db-player" id={`db-card-${pad.id}`} data-pc={pad.id} style={pcStyle(pc)}>
      <header className="db-player-head">
        <div className="db-pnum" title={`Manette ${slot}`}>
          <span>P{slot}</span>
        </div>
        <div className="db-ident">
          {renaming ? (
            <input
              type="text"
              className="db-rename-input"
              value={newName}
              autoFocus
              maxLength={40}
              onChange={(e) => setNewName(e.currentTarget.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename()
                else if (e.key === 'Escape') setRenaming(false)
              }}
              aria-label="Renommer"
            />
          ) : (
            <h2 className="db-h2">
              <span className="db-pname">{pad.name}</span>
              <button
                className="db-ghost-btn db-icon db-rename"
                onClick={() => {
                  setNewName(pad.name)
                  setRenaming(true)
                }}
                title="Renommer"
                aria-label="Renommer"
              >
                <Icon name="edit" size={14} />
              </button>
            </h2>
          )}
          <div className="db-meta">
            <span className="db-badge">{pad.modelName}</span>
            <span className="db-badge">
              <Icon name={wired ? 'usb' : 'bluetooth'} size={12} />
              {wired ? 'USB' : 'Bluetooth'}
            </span>
            {own && (
              <span className="db-badge">
                <Icon name="light" size={12} />
                Lumière perso
              </span>
            )}
            {pad.micMuted && (
              <span className="db-badge db-warn">
                <Icon name="mic" size={12} />
                Micro coupé
              </span>
            )}
            {pad.touchMouse && (
              <span className="db-badge db-ok">
                <Icon name="mouse" size={12} />
                Souris
              </span>
            )}
          </div>
        </div>
        <div className="db-moves">
          <button className="db-ghost-btn db-icon" disabled={slot <= 1} onClick={() => swap(-1)} title="Passer à l'emplacement précédent" aria-label="Passer à l'emplacement précédent">
            <Icon name="left" size={16} />
          </button>
          <button className="db-ghost-btn db-icon" disabled={isLast} onClick={() => swap(1)} title="Passer à l'emplacement suivant" aria-label="Passer à l'emplacement suivant">
            <Icon name="right" size={16} />
          </button>
        </div>
      </header>

      <div className={`db-hp db-${batteryClass}${charging ? ' db-charging' : ''}`} title={`Batterie ${battery} %`}>
        <span className="db-tag">Batterie</span>
        <div className="db-hp-bar">
          <span className="db-hp-fill" style={{ width: `${battery}%` }} />
        </div>
        <span className="db-hp-num">
          {battery}
          <small>%</small>
        </span>
        {charging && (
          <span className="db-hp-state">
            <Icon name="bolt" size={13} />
            En charge
          </span>
        )}
      </div>

      <div className="db-stage">
        <span className="db-ghost-num" aria-hidden="true">
          P{slot}
        </span>
        {team >= 0 && (
          <button
            className="db-team"
            style={{ ['--tc' as string]: toHex(s.party.teams[team].color), ['--tc-ink' as string]: contrastText(toHex(s.party.teams[team].color)) }}
            onClick={() => update((d) => void (d.page = 'party'))}
            title="Soirée"
          >
            {teamName(s.party, team)}
          </button>
        )}
        {view === 'history' ? (
          <InputHistory pad={pad} />
        ) : view === 'counter' ? (
          <div className="db-counter">
            <span className="db-display">Compteur d'appuis</span>
            <NotHere />
          </div>
        ) : (
          <Mirror model={pad.model} padId={pad.id} width={compact ? 300 : 330} />
        )}
        <div className="db-views">
          <button
            className={`db-ghost-btn db-icon${view === 'history' ? ' db-on' : ''}`}
            aria-pressed={view === 'history'}
            title={view === 'history' ? 'Vue de la manette' : 'Historique des touches · chaque entrée avec sa durée en frames (1/60 s)'}
            aria-label={view === 'history' ? 'Vue de la manette' : 'Historique des touches'}
            onClick={() => toggleView('history')}
          >
            <Icon name="history" size={17} />
          </button>
          <button
            className={`db-ghost-btn db-icon${view === 'counter' ? ' db-on' : ''}`}
            aria-pressed={view === 'counter'}
            title={view === 'counter' ? 'Vue de la manette' : "Compteur d'appuis · compte combien de fois un bouton est appuyé"}
            aria-label={view === 'counter' ? 'Vue de la manette' : "Compteur d'appuis"}
            onClick={() => toggleView('counter')}
          >
            <Icon name="target" size={17} />
          </button>
        </div>
      </div>

      <div className="db-controls">
        <label className="db-profile">
          <span className="db-tag">Profil</span>
          <select value={pad.profile} onChange={(e) => update((d) => void (d.pads.find((p) => p.id === pad.id)!.profile = e.currentTarget.value))}>
            {s.profiles.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="db-spacer" />
        <div className="db-actions">
          <button
            onClick={() =>
              update((d) => {
                d.lightingTarget = pad.id
                d.page = 'lighting'
              })
            }
          >
            <Icon name="light" size={15} />
            Lumière
          </button>
          {pad.touchMouse !== null && (
            <button
              className={`db-mouse${pad.touchMouse ? ' db-on' : ''}`}
              aria-pressed={pad.touchMouse}
              onClick={() => {
                const on = !pad.touchMouse
                update((d) => void (d.pads.find((p) => p.id === pad.id)!.touchMouse = on))
                toast(on ? 'Mode souris activé (simulé : le pointeur ne bouge pas ici)' : 'Mode souris désactivé')
              }}
              title="Le pavé tactile devient une souris"
            >
              <Icon name="mouse" size={15} />
              Mode souris
            </button>
          )}
          <button onClick={() => engine.identify(pad.id)} title="Fait clignoter et vibrer cette manette">
            <Icon name="pulse" size={15} />
            Identifier
          </button>
          <button
            className="db-power"
            disabled={wired}
            onClick={powerOff}
            title={wired ? "Branchée en USB, la manette est alimentée par le câble : débranchez-la pour l'éteindre." : 'Éteint cette manette'}
          >
            <Icon name="power" size={15} />
            Éteindre
          </button>
        </div>
      </div>

      <footer className="db-player-foot">
        <div className="db-spacer" />
        <button
          className="db-latency db-ghost-btn"
          title="Temps entre le signal de la manette et la mise à jour pour le jeu. Moyenne / pire cas. Cliquez pour repartir de zéro sur le pire cas. Dans cette mini-version, le chiffre mesure le calcul de la démo dans votre navigateur, pas le vrai logiciel."
          onClick={() => engine.resetLatency(pad.id)}
        >
          <span className="db-tag">Latence ajoutée (démo)</span>
          <b className="db-num" ref={avgRef}>
            0.000
          </b>
          <span className="db-num db-dim" ref={maxRef}>
            / 0.000 ms
          </span>
        </button>
      </footer>
    </article>
  )
}

const SYMBOLS: Record<string, string> = {
  triangle: '△',
  circle: '○',
  cross: '✕',
  square: '□',
  l1: 'L1',
  r1: 'R1',
  l3: 'L3',
  r3: 'R3',
  share: 'Create',
  options: 'Options',
  ps: 'PS',
  mute: 'Micro',
  touchpad: 'Pavé',
}
const PRO_SYMBOLS: Record<string, string> = { triangle: 'X', circle: 'A', cross: 'B', square: 'Y', l1: 'L', r1: 'R', share: '−', options: '+', ps: 'Home', touchpad: 'Capture' }
const ARROWS: Record<string, string> = { u: '↑', d: '↓', l: '←', r: '→', ul: '↖', ur: '↗', dl: '↙', dr: '↘' }

function inputLabels(model: Pad['model'], b: Set<string>): string[] {
  const out: string[] = []
  const v = b.has('dpad_up') ? 'u' : b.has('dpad_down') ? 'd' : ''
  const h = b.has('dpad_left') ? 'l' : b.has('dpad_right') ? 'r' : ''
  if (v || h) out.push(ARROWS[v + h])
  for (const k of b) {
    if (k.startsWith('dpad_')) continue
    out.push((model === 'switch_pro' ? PRO_SYMBOLS[k] : undefined) ?? SYMBOLS[k] ?? k)
  }
  return out
}

/** Historique des touches : chaque entrée avec sa durée en frames (1/60 s). */
function InputHistory({ pad }: { pad: Pad }) {
  const engine = useContext(EngineContext)
  const [rows, setRows] = useState<{ id: number; frames: number | null; keys: string[] }[]>([])
  useEffect(() => {
    let start = performance.now()
    let n = 0
    return engine.onButtons(pad.id, (b) => {
      const now = performance.now()
      const frames = Math.max(1, Math.round(((now - start) / 1000) * 60))
      start = now
      const keys = inputLabels(pad.model, b)
      setRows((r) => {
        const next = r.slice(0, 11)
        if (next[0] && next[0].frames === null) next[0] = { ...next[0], frames }
        if (keys.length) next.unshift({ id: ++n, frames: null, keys })
        return next
      })
    })
  }, [engine, pad.id, pad.model])
  return (
    <div className="db-history">
      <div className="db-history-head">
        <span className="db-tag">Frames</span>
        <span className="db-tag">Entrée</span>
      </div>
      {rows.length === 0 ? (
        <p className="db-hint">Appuyez sur des boutons : ils s'affichent ici.</p>
      ) : (
        rows.map((r) => (
          <div className="db-history-row" key={r.id}>
            <span className="db-num">{r.frames ?? '…'}</span>
            <span className="db-history-keys">
              {r.keys.map((k) => (
                <span key={k} className="db-key">
                  {k}
                </span>
              ))}
            </span>
          </div>
        ))
      )}
    </div>
  )
}

// Lumière -------------------------------------------------------------------

const EFFECTS: EffectType[] = ['slot_color', 'static', 'breathing', 'rainbow', 'color_cycle', 'strobe', 'battery_level', 'off']
const EFFECT_TEXT: Record<EffectType, [string, string]> = {
  slot_color: ['Couleur par manette', 'Une couleur différente par manette'],
  static: ['Fixe', 'Une seule couleur'],
  breathing: ['Respiration', "S'allume et s'éteint doucement"],
  rainbow: ['Arc-en-ciel', 'Passe par toutes les couleurs'],
  color_cycle: ['Cycle de couleurs', 'Votre propre liste de couleurs'],
  strobe: ['Stroboscope', 'Clignote'],
  battery_level: ['Batterie', 'La couleur indique la charge'],
  off: ['Éteinte', 'Barre lumineuse éteinte'],
}

const rgb = (c: Rgb) => `rgb(${c.r},${c.g},${c.b})`
const toSpeed = (period: number, base: number) => Math.min(10, Math.max(1, Math.round(base / period)))
const fromSpeed = (speed: number, base: number) => Math.round(base / speed)

function currentColor(l: LightingConfig): Rgb {
  const e = l.effect
  return 'color' in e ? e.color : SLOT_COLORS[0]
}

function swatch(type: EffectType, l: LightingConfig): string {
  const c = toHex(currentColor(l))
  switch (type) {
    case 'slot_color':
      return `linear-gradient(90deg, ${SLOT_COLORS.slice(0, 4)
        .map((s, i) => `${rgb(s)} ${i * 25}% ${(i + 1) * 25}%`)
        .join(',')})`
    case 'rainbow':
      return `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660, 720].map((h) => rgb(hsv(h, 1, 1))).join(',')})`
    case 'color_cycle':
      return `linear-gradient(90deg, ${c} 0 33.4%, #ff28a0 33.4% 66.7%, #00dcdc 66.7%)`
    case 'breathing':
      return `radial-gradient(closest-side, ${c}, transparent)`
    case 'battery_level':
      return 'linear-gradient(90deg, #ff1010, #ffd200, #00dc3c)'
    case 'strobe':
      return 'repeating-linear-gradient(90deg, #ffffff 0 12px, transparent 12px 20px)'
    case 'off':
      return 'linear-gradient(to top right, transparent calc(50% - 1px), #6a6873 50%, transparent calc(50% + 1px))'
    default:
      return `linear-gradient(${c}, ${c})`
  }
}

function makeEffect(type: EffectType, color: Rgb): Effect {
  switch (type) {
    case 'off':
      return { type: 'off' }
    case 'slot_color':
      return { type: 'slot_color' }
    case 'static':
      return { type: 'static', color }
    case 'breathing':
      return { type: 'breathing', color, period_ms: 3000, min_level: 0.05 }
    case 'rainbow':
      return { type: 'rainbow', period_ms: 6000, saturation: 1 }
    case 'color_cycle':
      return { type: 'color_cycle', colors: [color, { r: 255, g: 40, b: 160 }, { r: 0, g: 220, b: 220 }], step_ms: 1500, smooth: true }
    case 'strobe':
      return { type: 'strobe', color, on_ms: 80, off_ms: 420 }
    case 'battery_level':
      return { type: 'battery_level', empty: { r: 255, g: 0, b: 0 }, full: { r: 0, g: 220, b: 60 } }
  }
}

function ProfilePicker() {
  const { s, update } = useContext(AppContext)
  return (
    <label className="db-profile db-picker">
      <span className="db-tag">Profil</span>
      <select value={s.editedProfile} onChange={(e) => update((d) => void (d.editedProfile = e.currentTarget.value))}>
        {s.profiles.map((p, i) => (
          <option key={p.name} value={p.name}>
            {p.name}
            {i === 0 ? ' (Par défaut)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LightingPage() {
  const { s, update, compact } = useContext(AppContext)
  const engine = useContext(EngineContext)
  const target = s.pads.find((p) => p.id === s.lightingTarget) ?? null
  const own = target ? s.ownLighting[target.id] : undefined
  const profile = s.profiles.find((p) => p.name === s.editedProfile) ?? s.profiles[0]
  const lighting: LightingConfig = own ?? (target ? lightingOf(s, target) : profile.lighting)
  const editing = !target || !!own
  const [battery, setBattery] = useState(60)
  const slot = target ? s.pads.indexOf(target) + 1 : 1

  const edit = (fn: (l: LightingConfig) => void) =>
    update((d) => {
      const l = target ? d.ownLighting[target.id] : (d.profiles.find((p) => p.name === d.editedProfile) ?? d.profiles[0]).lighting
      if (l) fn(l)
    })

  // Aperçu en direct : la couleur est calculée à chaque image et écrite
  // directement sur la carte d'aperçu et sa manette.
  const cardRef = useRef<HTMLDivElement>(null)
  const hexRef = useRef<HTMLSpanElement>(null)
  const mirror = useRef<MirrorHandle | null>(null)
  const latest = useRef({ lighting, slot, battery, team: null as Rgb | null })
  const teamIdx = target && s.party.enabled ? (s.party.members[target.id] ?? -1) : -1
  latest.current = { lighting, slot, battery, team: teamIdx >= 0 ? s.party.teams[teamIdx].color : null }
  useEffect(() => {
    let lastHex = ''
    let lastLeds = -1
    return engine.addPreview({
      config: () => latest.current.lighting,
      slot: () => latest.current.slot,
      battery: () => latest.current.battery,
      team: () => latest.current.team,
      apply(hex, lit, leds) {
        mirror.current?.setGlow(hex, lit)
        if (leds !== lastLeds) {
          lastLeds = leds
          mirror.current?.setLeds(leds)
        }
        if (hex !== lastHex) {
          lastHex = hex
          cardRef.current?.style.setProperty('--p', hex)
          if (hexRef.current) hexRef.current.textContent = hex
        }
      },
    })
  }, [engine])

  const customize = () => {
    if (!target) return
    update((d) => {
      const copy = structuredClone(lightingOf(d, target))
      if (copy.effect.type === 'slot_color') copy.effect = { type: 'static', color: SLOT_COLORS[(slot - 1) % SLOT_COLORS.length] }
      d.ownLighting[target.id] = copy
    })
  }

  const e = lighting.effect
  const needsBattery = e.type === 'battery_level' || lighting.low_battery.enabled || lighting.player_leds.type === 'battery'
  const brightnessOptions = (['high', 'medium', 'low'] as Brightness[]).map((v) => ({ value: v, label: { high: 'Forte', medium: 'Moyenne', low: 'Faible' }[v] }))
  const micOptions = (['show_mute', 'on', 'pulse', 'off'] as MicLedMode[]).map((v) => ({
    value: v,
    label: { show_mute: 'Allumé quand le micro est coupé', on: 'Toujours allumé', pulse: 'Pulsation', off: 'Éteint' }[v],
  }))
  const ledOptions = (['slot_number', 'battery', 'custom', 'off'] as const).map((v) => ({
    value: v,
    label: { slot_number: 'Numéro de manette', battery: 'Jauge de batterie', custom: 'Personnalisé', off: 'Éteints' }[v],
  }))

  return (
    <section className="db-page">
      <PageHeader num={3} title="Lumière" subtitle="Les changements s'appliquent tout de suite à la manette.">
        {!target && <ProfilePicker />}
      </PageHeader>

      {s.pads.length > 0 && (
        <div className="db-targets" role="radiogroup" aria-label="Appliquer à">
          <span className="db-tag">Appliquer à</span>
          <button className={`db-target${!target ? ' db-active' : ''}`} role="radio" aria-checked={!target} onClick={() => update((d) => void (d.lightingTarget = null))}>
            <span className="db-chip db-all" />
            Toutes les manettes (profil)
          </button>
          {s.pads.map((c, i) => (
            <button
              key={c.id}
              className={`db-target${target?.id === c.id ? ' db-active' : ''}`}
              role="radio"
              aria-checked={target?.id === c.id}
              data-pc={c.id}
              style={pcStyle(engine.pc(c))}
              onClick={() => update((d) => void (d.lightingTarget = c.id))}
            >
              <span className="db-chip">P{i + 1}</span>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {target?.model === 'switch_pro' && (
        <div className="db-notice db-info">
          <p>Le Pro Controller n'a pas de barre lumineuse : seules ses LED de joueur suivent ces réglages (numéro de manette ou batterie).</p>
        </div>
      )}
      {target && !own ? (
        <div className="db-notice">
          <p>Cette manette utilise la lumière du profil « {target.profile} ».</p>
          <div className="db-spacer" />
          <button className="db-primary" onClick={customize}>
            Personnaliser la lumière de cette manette
          </button>
        </div>
      ) : target ? (
        <div className="db-notice db-info">
          <p>Cette manette a sa propre lumière.</p>
          <div className="db-spacer" />
          <button onClick={() => update((d) => void delete d.ownLighting[target.id])}>Revenir à la lumière du profil</button>
        </div>
      ) : null}

      <div className={`db-layout${editing ? '' : ' db-disabled'}`}>
        <div className="db-card db-preview" ref={cardRef}>
          <div className="db-preview-top">
            <span className="db-tag">Aperçu en direct</span>
            <span className="db-hexv" ref={hexRef}>
              #000000
            </span>
          </div>
          <div className="db-pstage">
            <div className="db-spill" />
            <Mirror
              model={target?.model ?? 'dual_sense'}
              padId={target?.id ?? null}
              width={compact ? 280 : 300}
              hud={false}
              ownGlow
              interactive={false}
              color={target ? engine.pc(target) : '#d9ff3d'}
              ink={target ? contrastText(engine.pc(target)) : '#0e1200'}
              onHandle={(h) => (mirror.current = h)}
            />
            <div className="db-floor" />
          </div>
          {needsBattery && <Slider label="Batterie" value={battery} min={0} max={100} step={1} format={(v) => `${v} %`} onChange={setBattery} />}
        </div>

        <div className="db-stack">
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Effet</h2>
            <div className="db-tiles">
              {EFFECTS.map((type) => (
                <button
                  key={type}
                  className={`db-tile db-fx-${type}${e.type === type ? ' db-active' : ''}`}
                  aria-pressed={e.type === type}
                  onClick={() => edit((l) => void (l.effect = makeEffect(type, currentColor(l))))}
                >
                  <span className="db-sw" style={{ ['--sw' as string]: swatch(type, lighting) }} />
                  <span className="db-tile-name">{EFFECT_TEXT[type][0]}</span>
                  <span className="db-tile-desc">{EFFECT_TEXT[type][1]}</span>
                </button>
              ))}
            </div>
            {e.type !== 'off' && e.type !== 'slot_color' && <div className="db-divider" />}
            <EffectParams lighting={lighting} edit={edit} />
          </div>

          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Général</h2>
            <Slider label="Luminosité" value={lighting.brightness} min={0} max={1} step={0.01} format={pctF} onChange={(v) => edit((l) => void (l.brightness = v))} />
            <Toggle label="Prévenir quand la batterie est faible" checked={lighting.low_battery.enabled} onChange={(v) => edit((l) => void (l.low_battery.enabled = v))} />
            {lighting.low_battery.enabled && (
              <div className="db-params db-indent">
                <Slider
                  label="Prévenir à"
                  value={lighting.low_battery.threshold}
                  min={5}
                  max={50}
                  step={5}
                  format={(v) => `${v} %`}
                  onChange={(v) => edit((l) => void (l.low_battery.threshold = v))}
                />
                <ColorInput label="Couleur d'alerte" value={lighting.low_battery.color} presets={false} onChange={(c) => edit((l) => void (l.low_battery.color = c))} />
              </div>
            )}
            <Toggle label="Pulser doucement pendant la charge" checked={lighting.charging_indicator} onChange={(v) => edit((l) => void (l.charging_indicator = v))} />
            <Toggle label="Décaler les animations entre les manettes (effet de vague)" checked={lighting.offset_by_slot} onChange={(v) => edit((l) => void (l.offset_by_slot = v))} />
          </div>

          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Extras DualSense</h2>
            <div className="db-field">
              <span className="db-label">Voyants joueur (sous le pavé tactile)</span>
              <Segmented
                options={ledOptions}
                value={lighting.player_leds.type}
                onChange={(v) => edit((l) => void (l.player_leds = v === 'custom' ? { type: 'custom', pattern: 0b10101 } : { type: v }))}
              />
              {lighting.player_leds.type === 'custom' && (
                <div className="db-leds">
                  {[0, 1, 2, 3, 4].map((i) => {
                    const m = lighting.player_leds as { type: 'custom'; pattern: number }
                    const on = !!(m.pattern & (1 << i))
                    return (
                      <button
                        key={i}
                        className={`db-led${on ? ' db-on' : ''}`}
                        aria-label={`LED ${i + 1}`}
                        aria-pressed={on}
                        onClick={() =>
                          edit((l) => {
                            if (l.player_leds.type === 'custom') l.player_leds.pattern ^= 1 << i
                          })
                        }
                      />
                    )
                  })}
                </div>
              )}
            </div>
            <div className="db-field">
              <span className="db-label">Luminosité des voyants joueur</span>
              <Segmented options={brightnessOptions} value={lighting.player_led_brightness} onChange={(v) => edit((l) => void (l.player_led_brightness = v))} />
            </div>
            <div className="db-field">
              <span className="db-label">Voyant du micro</span>
              <Segmented options={micOptions} value={lighting.mic_led} onChange={(v) => edit((l) => void (l.mic_led = v))} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function EffectParams({ lighting, edit }: { lighting: LightingConfig; edit: (fn: (l: LightingConfig) => void) => void }) {
  const e = lighting.effect
  const setEffect = <T extends Effect>(fn: (e: T) => void) => edit((l) => fn(l.effect as T))
  const speed = { left: 'Lent', right: 'Rapide', min: 1, max: 10, step: 1 }
  switch (e.type) {
    case 'static':
      return <ColorInput label="Couleur" value={e.color} onChange={(c) => setEffect<typeof e>((x) => void (x.color = c))} />
    case 'breathing':
      return (
        <>
          <ColorInput label="Couleur" value={e.color} onChange={(c) => setEffect<typeof e>((x) => void (x.color = c))} />
          <div className="db-params">
            <Slider label="Vitesse" value={toSpeed(e.period_ms, 12000)} {...speed} onChange={(v) => setEffect<typeof e>((x) => void (x.period_ms = fromSpeed(v, 12000)))} />
            <Slider label="Point le plus sombre" value={e.min_level} min={0} max={0.9} step={0.05} format={pctF} onChange={(v) => setEffect<typeof e>((x) => void (x.min_level = v))} />
          </div>
        </>
      )
    case 'rainbow':
      return (
        <div className="db-params">
          <Slider label="Vitesse" value={toSpeed(e.period_ms, 20000)} {...speed} onChange={(v) => setEffect<typeof e>((x) => void (x.period_ms = fromSpeed(v, 20000)))} />
          <Slider label="Intensité des couleurs" value={e.saturation} min={0.2} max={1} step={0.05} format={pctF} onChange={(v) => setEffect<typeof e>((x) => void (x.saturation = v))} />
        </div>
      )
    case 'color_cycle':
      return (
        <>
          <span className="db-label">Couleurs</span>
          <div className="db-cycle">
            {e.colors.map((c, i) => (
              <div className="db-cycle-item" key={i}>
                <ColorInput value={c} presets={false} onChange={(nc) => setEffect<typeof e>((x) => void (x.colors[i] = nc))} />
                {e.colors.length > 2 && (
                  <button className="db-ghost-btn db-icon" aria-label="Retirer cette couleur" onClick={() => setEffect<typeof e>((x) => void x.colors.splice(i, 1))}>
                    ✕
                  </button>
                )}
              </div>
            ))}
            {e.colors.length < 8 && <button onClick={() => setEffect<typeof e>((x) => void x.colors.push({ r: 255, g: 255, b: 255 }))}>+ Ajouter une couleur</button>}
          </div>
          <div className="db-params">
            <Slider label="Vitesse" value={toSpeed(e.step_ms, 8000)} {...speed} onChange={(v) => setEffect<typeof e>((x) => void (x.step_ms = fromSpeed(v, 8000)))} />
            <Toggle label="Transitions douces" checked={e.smooth} onChange={(v) => setEffect<typeof e>((x) => void (x.smooth = v))} />
          </div>
        </>
      )
    case 'strobe':
      return (
        <>
          <ColorInput label="Couleur" value={e.color} onChange={(c) => setEffect<typeof e>((x) => void (x.color = c))} />
          <div className="db-params">
            <Slider label="Durée du flash" value={e.on_ms} min={20} max={1000} step={10} format={(v) => `${v} ms`} onChange={(v) => setEffect<typeof e>((x) => void (x.on_ms = v))} />
            <Slider label="Durée de la pause" value={e.off_ms} min={20} max={2000} step={10} format={(v) => `${v} ms`} onChange={(v) => setEffect<typeof e>((x) => void (x.off_ms = v))} />
          </div>
        </>
      )
    case 'battery_level':
      return (
        <div className="db-params">
          <ColorInput label="Vide" value={e.empty} presets={false} onChange={(c) => setEffect<typeof e>((x) => void (x.empty = c))} />
          <ColorInput label="Pleine" value={e.full} presets={false} onChange={(c) => setEffect<typeof e>((x) => void (x.full = c))} />
        </div>
      )
    default:
      return null
  }
}

// Profils -------------------------------------------------------------------

type ProfileTab = 'general' | 'buttons' | 'sticks' | 'triggers' | 'vibration'
const TABS: { value: ProfileTab; label: string }[] = [
  { value: 'general', label: 'Général' },
  { value: 'buttons', label: 'Boutons' },
  { value: 'sticks', label: 'Sticks' },
  { value: 'triggers', label: 'Gâchettes' },
  { value: 'vibration', label: 'Vibration' },
]

export function ProfilesPage() {
  const { s, update, toast } = useContext(AppContext)
  const [tab, setTab] = useState<ProfileTab>('sticks')
  const [armed, setArmed] = useState(false)
  const [draftName, setDraftName] = useState<string | null>(null)
  const [game, setGame] = useState('')
  const profile = s.profiles.find((p) => p.name === s.editedProfile) ?? s.profiles[0]
  const isDefault = profile === s.profiles[0]

  const editP = (fn: (p: Profile) => void) => update((d) => fn(d.profiles.find((p) => p.name === profile.name)!))
  const uniqueName = (base: string) => {
    let n = base
    for (let i = 2; s.profiles.some((p) => p.name === n); i++) n = `${base} ${i}`
    return n
  }
  const create = (from?: Profile) => {
    const name = uniqueName(from ? from.name : 'Nouveau profil')
    update((d) => {
      const p = from ? { ...structuredClone(from), name } : defaultProfile(name)
      d.profiles.push(p)
      d.editedProfile = name
    })
  }
  const remove = () => {
    if (isDefault) return
    if (!armed) {
      setArmed(true)
      window.setTimeout(() => setArmed(false), 2500)
      return
    }
    setArmed(false)
    update((d) => {
      d.profiles = d.profiles.filter((p) => p.name !== profile.name)
      for (const pad of d.pads) if (pad.profile === profile.name) pad.profile = d.profiles[0].name
      d.editedProfile = d.profiles[0].name
    })
  }
  const rename = () => {
    if (draftName === null) return
    const n = draftName.trim()
    setDraftName(null)
    if (!n || n === profile.name) return
    if (s.profiles.some((p) => p.name === n)) {
      toast(`Un profil nommé « ${n} » existe déjà.`)
      return
    }
    update((d) => {
      d.profiles.find((p) => p.name === profile.name)!.name = n
      for (const pad of d.pads) if (pad.profile === profile.name) pad.profile = n
      d.editedProfile = n
    })
  }

  const firstPad = s.pads[0]?.id ?? null
  const stickEditor = (title: string, sc: StickConfig, which: 'l' | 'r') => {
    const key = which === 'l' ? 'left_stick' : 'right_stick'
    const set = (fn: (c: StickConfig) => void) => editP((p) => fn(p[key]))
    return (
      <div className="db-card db-stack">
        <div className="db-row">
          <h2 className="db-h2 db-section">{title}</h2>
          <div className="db-spacer" />
          <button className="db-ghost-btn db-icon" aria-label="Réinitialiser" onClick={() => set((c) => Object.assign(c, defaultStick()))}>
            ↺
          </button>
        </div>
        <div className="db-stick-grid">
          <StickTest config={sc} padId={firstPad} which={which} />
          <div className="db-stack">
            <Toggle
              label="Directions nettes (précision clavier)"
              hint="Le stick n'envoie que des appuis complets dans 8 directions, comme les flèches du clavier : un déplacement sur le côté ne se transforme jamais en « bas ». Idéal pour les jeux de combat et de plateforme comme Brawlhalla."
              checked={sc.digital}
              onChange={(v) => set((c) => void (c.digital = v))}
            />
            {sc.digital ? (
              <>
                <Toggle
                  label="Déclenchement rapide"
                  hint="Comme les claviers gaming : une direction s'active dès que vous poussez un peu le stick, et se relâche dès que vous relâchez un peu, où que soit le stick. Dashs et demi-tours plus rapides."
                  checked={sc.rapid}
                  onChange={(v) => set((c) => void (c.rapid = v))}
                />
                {sc.rapid ? (
                  <Slider
                    label="Sensibilité"
                    hint="Mouvement nécessaire pour appuyer ou relâcher. Plus bas = plus rapide, plus haut = moins d'appuis involontaires."
                    value={sc.rapid_sensitivity}
                    min={0.03}
                    max={0.3}
                    step={0.01}
                    format={pctF}
                    onChange={(v) => set((c) => void (c.rapid_sensitivity = v))}
                  />
                ) : (
                  <Slider
                    label="Poussée nécessaire"
                    hint="Jusqu'où pousser le stick pour qu'une direction compte."
                    value={sc.digital_threshold}
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    format={pctF}
                    onChange={(v) => set((c) => void (c.digital_threshold = v))}
                  />
                )}
                <Slider
                  label="Zones des diagonales"
                  hint="Des diagonales plus étroites rendent les côtés et le bas plus faciles à viser. 0° = 4 directions seulement."
                  value={sc.diagonal_width}
                  min={0}
                  max={60}
                  step={5}
                  format={(v) => `${v}°`}
                  onChange={(v) => set((c) => void (c.diagonal_width = v))}
                />
              </>
            ) : (
              <>
                <Slider label="Zone morte" hint="Ignore les petits mouvements (drift du stick)." value={sc.deadzone} min={0} max={0.5} step={0.01} format={pctF} onChange={(v) => set((c) => void (c.deadzone = v))} />
                <Slider label="Anti zone morte" hint="Compense la zone morte ajoutée par le jeu." value={sc.anti_deadzone} min={0} max={0.5} step={0.01} format={pctF} onChange={(v) => set((c) => void (c.anti_deadzone = v))} />
                <Slider label="Inclinaison maximale à" value={sc.outer} min={0.5} max={1} step={0.01} format={pctF} onChange={(v) => set((c) => void (c.outer = v))} />
                <Slider label="Courbe de réponse" hint="Plus haut = plus précis au centre." value={sc.curve} min={0.3} max={3} step={0.05} format={(v) => v.toFixed(2)} onChange={(v) => set((c) => void (c.curve = v))} />
              </>
            )}
            <div className="db-inverts">
              <Toggle label="Inverser l'horizontale" checked={sc.invert_x} onChange={(v) => set((c) => void (c.invert_x = v))} />
              <Toggle label="Inverser la verticale" checked={sc.invert_y} onChange={(v) => set((c) => void (c.invert_y = v))} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="db-page">
      <PageHeader num={4} title="Profils" subtitle="Un profil regroupe la lumière, les boutons, les sticks et la vibration. Associez des jeux pour changer automatiquement." />
      <div className="db-plist-layout">
        <aside className="db-plist">
          {s.profiles.map((p, i) => (
            <button key={p.name} className={`db-pitem${p.name === profile.name ? ' db-active' : ''}`} onClick={() => update((d) => void (d.editedProfile = p.name))}>
              <span className="db-idx">{String(i + 1).padStart(2, '0')}</span>
              <span className="db-pitem-name">{p.name}</span>
              <span className="db-pitem-meta">{i === 0 ? 'Par défaut' : p.games.length ? `${p.games.length} jeu${p.games.length > 1 ? 'x' : ''}` : ''}</span>
            </button>
          ))}
          <div className="db-divider" />
          <button className="db-ghost-btn" onClick={() => create()}>
            <Icon name="plus" size={14} /> Nouveau profil
          </button>
          <button className="db-ghost-btn" onClick={() => create(profile)}>
            <Icon name="copy" size={14} /> Dupliquer
          </button>
          <button className={`db-ghost-btn db-danger${armed ? ' db-armed' : ''}`} disabled={isDefault} onClick={remove}>
            <Icon name="trash" size={14} />
            {armed ? 'Recliquez pour supprimer' : 'Supprimer'}
          </button>
        </aside>
        <div className="db-stack db-editor">
          <Segmented big options={TABS} value={tab} onChange={setTab} label="Réglages du profil" />
          {tab === 'general' ? (
            <div className="db-card db-stack">
              <div className="db-field">
                <label className="db-label" htmlFor="db-profile-name">
                  Nom
                </label>
                <input
                  id="db-profile-name"
                  type="text"
                  value={draftName ?? profile.name}
                  onChange={(e) => setDraftName(e.currentTarget.value)}
                  onBlur={rename}
                  onKeyDown={(e) => e.key === 'Enter' && rename()}
                />
                {isDefault && <span className="db-hint">Utilisé quand rien d'autre ne s'applique</span>}
              </div>
              <div className="db-field">
                <span className="db-label">Manette virtuelle</span>
                <Segmented
                  options={[
                    { value: 'xbox360', label: 'Manette Xbox 360 (recommandé)' },
                    { value: 'none', label: 'Aucune : les jeux voient la manette PlayStation' },
                  ]}
                  value={profile.virtual_kind}
                  onChange={(v) => editP((p) => void (p.virtual_kind = v))}
                />
                <span className="db-hint">S'applique quand la manette se reconnecte.</span>
              </div>
              <div className="db-field">
                <span className="db-label">Jeux qui utilisent ce profil</span>
                <span className="db-hint">Quand un de ces programmes est au premier plan, toutes les manettes passent sur ce profil.</span>
                <div className="db-row">
                  <input
                    type="text"
                    placeholder="ex. eldenring.exe"
                    value={game}
                    onChange={(e) => setGame(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && game.trim()) {
                        editP((p) => void p.games.push(game.trim()))
                        setGame('')
                      }
                    }}
                    aria-label="Jeu à associer"
                  />
                  <button
                    onClick={() => {
                      if (!game.trim()) return
                      editP((p) => void p.games.push(game.trim()))
                      setGame('')
                    }}
                  >
                    Ajouter
                  </button>
                </div>
                {profile.games.length === 0 ? (
                  <p className="db-muted db-small">Aucun jeu associé.</p>
                ) : (
                  <div className="db-games">
                    {profile.games.map((g, i) => (
                      <span className="db-badge" key={`${g}-${i}`}>
                        <Icon name="game" size={12} />
                        {g}
                        <button className="db-x" aria-label={`Retirer ${g}`} onClick={() => editP((p) => void p.games.splice(i, 1))}>
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'sticks' ? (
            <>
              {stickEditor('Stick gauche', profile.left_stick, 'l')}
              {stickEditor('Stick droit', profile.right_stick, 'r')}
              <div className="db-card">
                <Toggle label="Échanger les sticks gauche et droit" checked={profile.swap_sticks} onChange={(v) => editP((p) => void (p.swap_sticks = v))} />
              </div>
            </>
          ) : (
            <div className="db-card db-stack">
              <h2 className="db-h2 db-section">{TABS.find((t) => t.value === tab)!.label}</h2>
              <NotHere />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// Soirée --------------------------------------------------------------------

export function PartyPage() {
  const { s, update, toast } = useContext(AppContext)
  const engine = useContext(EngineContext)
  const p = s.party
  const [armed, setArmed] = useState(false)
  const maxWins = Math.max(...p.teams.map((t) => t.wins))
  const leader = maxWins > 0 && p.teams.filter((t) => t.wins === maxWins).length === 1 ? p.teams.findIndex((t) => t.wins === maxWins) : -1

  const shuffle = () => {
    const ids = s.pads.map((c) => c.id).sort(() => Math.random() - 0.5)
    update((d) => {
      d.party.enabled = true
      d.party.members = {}
      ids.forEach((id, i) => (d.party.members[id] = i % d.party.teams.length))
    })
    for (const [i, id] of ids.entries()) engine.celebrate([id], p.teams[i % p.teams.length].color, 1400)
    toast('Équipes tirées ! Regardez votre manette.')
  }
  const setCount = (n: number) =>
    update((d) => {
      while (d.party.teams.length < n) d.party.teams.push({ name: '', color: { ...TEAM_COLORS[d.party.teams.length] }, wins: 0 })
      d.party.teams = d.party.teams.slice(0, n)
      for (const id of Object.keys(d.party.members)) if (d.party.members[id] >= n) delete d.party.members[id]
    })
  const resetScores = () => {
    if (!armed) {
      setArmed(true)
      window.setTimeout(() => setArmed(false), 2500)
      return
    }
    setArmed(false)
    update((d) => d.party.teams.forEach((t) => (t.wins = 0)))
  }
  const members = (i: number) => s.pads.filter((c) => p.members[c.id] === i)

  return (
    <section className="db-page">
      <PageHeader num={2} title="Soirée" subtitle="Des équipes, leurs couleurs sur les manettes et le score de la soirée.">
        <button
          className={p.enabled ? 'db-primary' : ''}
          aria-pressed={p.enabled}
          title="Les manettes prennent la couleur de leur équipe"
          onClick={() => update((d) => void (d.party.enabled = !d.party.enabled))}
        >
          Mode soirée
        </button>
        <button className="db-primary" onClick={shuffle} title="Répartit les joueurs au hasard ; chaque manette clignote ensuite à la couleur de son équipe.">
          <Icon name="shuffle" size={15} />
          Tirer les équipes
        </button>
      </PageHeader>

      {!p.enabled && (
        <div className="db-notice db-info">
          <p>Mode soirée désactivé : les manettes gardent leur lumière habituelle. Activez-le, ou tirez les équipes au sort.</p>
        </div>
      )}

      <div className="db-card db-stack">
        <div className="db-row db-wrap">
          <h2 className="db-h2 db-section">Équipes</h2>
          <div className="db-spacer" />
          <span className="db-tag">Équipes</span>
          <Segmented options={[2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} value={String(p.teams.length)} onChange={(v) => setCount(Number(v))} big label="Nombre d'équipes" />
          <button className="db-ghost-btn" onClick={resetScores}>
            {armed ? 'Cliquez encore pour confirmer' : 'Remettre à zéro'}
          </button>
        </div>
        <div className="db-teams">
          {p.teams.map((t, i) => {
            const tc = toHex(t.color)
            return (
              <div key={i} className={`db-team-card${leader === i ? ' db-leader' : ''}`} style={{ ['--tc' as string]: tc, ['--tc-ink' as string]: contrastText(tc) }}>
                {leader === i && (
                  <span className="db-lead-tag">
                    <Icon name="trophy" size={12} />
                    En tête
                  </span>
                )}
                <div className="db-team-head">
                  <span className="db-team-sq" />
                  <span className="db-display db-team-name">{teamName(p, i)}</span>
                </div>
                <div className="db-wins">
                  <b>{t.wins}</b>
                  <span className="db-tag">victoires</span>
                </div>
                <div className="db-row">
                  <button
                    className="db-win"
                    title="Une victoire de plus : les manettes de l'équipe font la fête"
                    onClick={() => {
                      update((d) => void (d.party.teams[i].wins += 1))
                      engine.celebrate(
                        members(i).map((c) => c.id),
                        null,
                      )
                    }}
                  >
                    <Icon name="trophy" size={15} />
                    Victoire
                  </button>
                  <button className="db-ghost-btn db-icon" aria-label="Retirer une victoire" disabled={t.wins === 0} onClick={() => update((d) => void (d.party.teams[i].wins = Math.max(0, d.party.teams[i].wins - 1)))}>
                    <Icon name="minus" size={15} />
                  </button>
                </div>
                <div className="db-members">
                  {members(i).length === 0 ? (
                    <span className="db-hint">Personne pour l'instant</span>
                  ) : (
                    members(i).map((c) => (
                      <span key={c.id} className="db-member" data-pc={c.id} style={pcStyle(engine.pc(c))}>
                        <span className="db-chip">P{s.pads.indexOf(c) + 1}</span>
                        {c.name}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="db-card db-stack">
        <div className="db-row db-wrap">
          <h2 className="db-h2 db-section">Joueurs</h2>
          <div className="db-spacer" />
          <button
            onClick={() => {
              for (const c of s.pads) {
                const ti = p.members[c.id]
                if (ti !== undefined) engine.celebrate([c.id], p.teams[ti].color, 1400)
              }
            }}
            title="Chaque manette clignote à la couleur de son équipe"
          >
            <Icon name="pulse" size={15} />
            Montrer les équipes
          </button>
        </div>
        <p className="db-hint">Choisissez l'équipe de chaque joueur, ou tirez au sort.</p>
        {s.pads.map((c, i) => (
          <div className="db-player-row" key={c.id}>
            <span className="db-member" data-pc={c.id} style={pcStyle(engine.pc(c))}>
              <span className="db-chip">P{i + 1}</span>
              {c.name}
            </span>
            <div className="db-spacer" />
            <Segmented
              label={`Équipe de ${c.name}`}
              options={[...p.teams.map((_, ti) => ({ value: String(ti), label: teamName(p, ti) })), { value: '-1', label: 'Aucune' }]}
              value={String(p.members[c.id] ?? -1)}
              onChange={(v) =>
                update((d) => {
                  const n = Number(v)
                  if (n < 0) delete d.party.members[c.id]
                  else d.party.members[c.id] = n
                })
              }
            />
          </div>
        ))}
        {s.pads.some((c) => c.model === 'switch_pro') && <p className="db-hint">Le Pro Controller n'a pas de barre lumineuse : son équipe ne s'affiche qu'ici.</p>}
      </div>

      <div className="db-card db-stack">
        <h2 className="db-h2 db-section">Téléphones</h2>
        <NotHere />
      </div>
    </section>
  )
}

// Réglages ------------------------------------------------------------------

export function SettingsPage() {
  const { s, update } = useContext(AppContext)
  const set = <K extends keyof AppState>(k: K, v: AppState[K]) => update((d) => void (d[k] = v))
  return (
    <section className="db-page">
      <PageHeader num={5} title="Réglages" />
      <div className="db-settings-grid">
        <div className="db-stack">
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Général</h2>
            <div className="db-row">
              <span className="db-label">Langue</span>
              <div className="db-spacer" />
              <select defaultValue="auto" aria-label="Langue">
                <option value="auto">Automatique</option>
                <option value="fr">Français</option>
              </select>
            </div>
            <Toggle label="Lancer DualBridge au démarrage de l'ordinateur" checked={s.autostart} onChange={(v) => set('autostart', v)} />
            <Toggle label="Rester dans la zone de notification quand la fenêtre est fermée" checked={s.tray} onChange={(v) => set('tray', v)} />
            <Toggle label="Démarrer caché dans la zone de notification" checked={s.startMinimized} onChange={(v) => set('startMinimized', v)} />
            <Toggle label="Changer de profil automatiquement pour les jeux associés" checked={s.autoProfile} onChange={(v) => set('autoProfile', v)} />
          </div>
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Mode souris</h2>
            <p className="db-hint">Le pavé tactile devient une souris. Activez-le pour chaque manette avec son bouton Mode souris, sur la page Manettes.</p>
            <Slider label="Vitesse du pointeur" value={s.mouseSpeed} min={0.2} max={3} step={0.1} format={(v) => `×${v.toFixed(1)}`} left="Lente" right="Rapide" onChange={(v) => set('mouseSpeed', v)} />
          </div>
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Batterie</h2>
            <Toggle
              label="Économie de batterie"
              hint="Éteint les barres lumineuses et baisse les LED de joueur : la barre lumineuse est ce qui vide le plus la batterie après les vibrations."
              checked={s.saver}
              onChange={(v) => set('saver', v)}
            />
            <div className="db-row">
              <span className="db-toggle-text">
                <span className="db-name">Éteindre les manettes inutilisées depuis</span>
                <span className="db-hint">Manettes sans fil uniquement, comme sur PlayStation.</span>
              </span>
              <select value={s.idleOff} onChange={(e) => set('idleOff', Number(e.currentTarget.value))} aria-label="Éteindre les manettes inutilisées depuis">
                {[0, 5, 10, 15, 30].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Jamais' : `${n} min`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Alertes sur la manette</h2>
            <p className="db-hint">Les manettes clignotent, et vibrent, pour que les joueurs le voient sans regarder l'écran.</p>
            <Toggle label="Batterie faible" hint="Elle clignote et vibre à 15 %, puis à 5 %." checked={s.alerts.low_battery} onChange={(v) => update((d) => void (d.alerts.low_battery = v))} />
            <Toggle
              label="Une manette se déconnecte"
              hint="Les autres manettes clignotent à la couleur du joueur parti (pas quand vous l'éteignez)."
              checked={s.alerts.disconnect}
              onChange={(v) => update((d) => void (d.alerts.disconnect = v))}
            />
            <Toggle label="Charge terminée" hint="Elle s'allume en vert quand la batterie est pleine." checked={s.alerts.charged} onChange={(v) => update((d) => void (d.alerts.charged = v))} />
            <Toggle label="Vibrer" hint="Sinon, les alertes ne font que clignoter." checked={s.alerts.vibrate} onChange={(v) => update((d) => void (d.alerts.vibrate = v))} />
          </div>
        </div>
        <div className="db-stack">
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">Pilotes</h2>
            <NotHere />
          </div>
          <div className="db-card db-stack">
            <h2 className="db-h2 db-section">À propos</h2>
            <div className="db-about-title">
              <span className="db-wordmark db-big-word">
                Dual<b>Bridge</b>
              </span>
              <span className="db-badge">Version 0.6.0</span>
            </div>
            <p className="db-muted">Logiciel libre sous licence GPL-3.0. Sans lien avec Sony, Nintendo, Microsoft ou DS4Windows.</p>
            <p className="db-muted db-small">
              Photos des manettes : Wikimedia Commons. DualSense : Chris Woodrich, CC BY-SA 4.0, modifiée. DualShock 4 et manette Pro : Evan-Amos, domaine public.
            </p>
            <p className="db-hint">Mini-version de démonstration : les manettes sont simulées, rien n'est piloté.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

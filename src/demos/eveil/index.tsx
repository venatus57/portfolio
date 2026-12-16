import '@fontsource/rajdhani/500.css'
import '@fontsource/rajdhani/600.css'
import '@fontsource/rajdhani/700.css'
import '@fontsource-variable/exo-2'
import './eveil.css'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Activity, Archive, Check, Footprints, Plus, ScanLine, ScrollText, Sparkles, X } from 'lucide-react'
import type { DemoProps } from '../types'
import { PhoneStatusBar } from '../../shell/PhoneStatusBar'
import { Hologram } from './Hologram'
import {
  addXp,
  attrGain,
  ATTRS,
  EXERCISES,
  KIND_COLOR,
  KIND_LABEL,
  power,
  questReward,
  RANK_COLORS,
  rankOf,
  START_HUNTER,
  START_QUESTS,
  streakMult,
  titleOf,
  xpToNext,
  type AttrKey,
  type Hunter,
  type Quest,
  type QuestKind,
  type Rank,
} from './game'

type Tab = 'statut' | 'quetes' | 'course' | 'systeme' | 'archives'

const C = {
  primary: '#3FB8FF',
  light: '#8FDBFF',
  gold: '#FFC94A',
  danger: '#E5383B',
  success: '#3DDC97',
  warn: '#FF9F43',
  violet: '#8B6CFF',
}

const REST_MS = 45_000

interface Session {
  questId: string
  index: number
  pending: number
  startedAt: number
  restUntil: number | null
  repXp: number
  levels: number
  done: null | { repXp: number; reward: number; bonus: number; total: number; levels: number; level: number }
}

interface ArchiveEntry {
  id: string
  when: string
  kind: QuestKind | 'partial'
  title: string
  detail: string
  xp: number
}

interface SysMessage {
  id: string
  when: string
  title: string
  text: string
}

const START_ARCHIVES: ArchiveEntry[] = [
  { id: 'a1', when: 'Hier', kind: 'daily', title: 'Entraînement du jour', detail: 'Pompes 20 · Squats 30 · Jumping jacks 40', xp: 71 },
  { id: 'a2', when: 'Il y a 2 jours', kind: 'urgent', title: 'Épreuve du pont', detail: 'Squats 60 · Pompes 30', xp: 138 },
  { id: 'a3', when: 'Il y a 3 jours', kind: 'daily', title: 'Entraînement du jour', detail: 'Pompes 20 · Squats 30 · Jumping jacks 40', xp: 70 },
  { id: 'a4', when: 'Il y a 5 jours', kind: 'dungeon', title: 'Donjon de la crypte', detail: 'Jumping jacks 100 · Squats 50 · Pompes 40', xp: 246 },
]

const START_MESSAGES: SysMessage[] = [
  {
    id: 'm4',
    when: '08:15',
    title: 'Analyse du Système',
    text: 'Ta force progresse plus vite que ton agilité. Le Système recommande des jumping jacks pour équilibrer ton profil.',
  },
  {
    id: 'm3',
    when: '07:30',
    title: 'Faille détectée',
    text: 'Une quête urgente de rang D est apparue. Elle disparaîtra à l’échéance, avec sa récompense.',
  },
  {
    id: 'm2',
    when: '07:02',
    title: 'Série maintenue',
    text: 'Sept jours sans faillir. Ton multiplicateur de série passe à ×1,14 sur les récompenses de quête.',
  },
  {
    id: 'm1',
    when: '07:00',
    title: 'Quête quotidienne attribuée',
    text: 'Chasseur Alex, ta quête du jour est disponible. Pompes, squats, jumping jacks : le Système attend ta réponse avant minuit.',
  },
]

const SYSTEM_BRIEF =
  'Chasseur, la faille de ce soir est instable. Le Système a mesuré ta régularité de la semaine et maintient la charge de la quête quotidienne. Ne laisse pas passer l’échéance : une quête manquée ouvre la zone de pénalité. Achève l’entraînement du jour et tu franchiras le niveau 5.'

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [active])
  return now
}

const pad = (n: number) => String(n).padStart(2, '0')
const fmtNum = (n: number) => Math.floor(n).toLocaleString('fr-FR')
const fmtMult = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
const fmtDec = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
function untilMidnight(now: number) {
  const d = new Date(now)
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
  return Math.max(0, m - now)
}
function fmtHMS(ms: number) {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}
function fmtHM(ms: number) {
  const m = Math.floor(ms / 60000)
  return `${Math.floor(m / 60)} H ${pad(m % 60)}`
}
function fmtMS(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${pad(s % 60)}`
}
const clock = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const acc = (color: string) => ({ '--ac': color }) as CSSProperties

// ---------------------------------------------------------------------------
// Briques visuelles
// ---------------------------------------------------------------------------

function Win({
  accent = C.primary,
  title,
  badge,
  children,
  className = '',
}: {
  accent?: string
  title?: string
  badge?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`ev-win ev-unfold ${className}`} style={acc(accent)}>
      <span className="ev-c ev-c-tl" aria-hidden="true" />
      <span className="ev-c ev-c-tr" aria-hidden="true" />
      <span className="ev-c ev-c-bl" aria-hidden="true" />
      <span className="ev-c ev-c-br" aria-hidden="true" />
      {title && (
        <header className="ev-win-head">
          <h2 className="ev-win-title">{title}</h2>
          <span className="ev-win-rule" aria-hidden="true" />
          {badge !== undefined && <span className="ev-win-badge">{badge}</span>}
        </header>
      )}
      {children}
    </section>
  )
}

function RankDiamond({ rank, size }: { rank: Rank; size: number }) {
  return (
    <span
      className="ev-rank"
      style={{ ...acc(RANK_COLORS[rank]), width: size, height: size, fontSize: size * 0.42 }}
      aria-label={`Rang ${rank}`}
    >
      <span className="ev-rank-box" style={{ width: size * 0.7, height: size * 0.7 }} aria-hidden="true" />
      <span className="ev-rank-letter">{rank}</span>
    </span>
  )
}

function Bar({ value, max, color, h = 4 }: { value: number; max: number; color: string; h?: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="ev-bar" style={{ height: h }}>
      <div className="ev-bar-fill" style={{ width: `${pct}%`, ...acc(color) }} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Statut
// ---------------------------------------------------------------------------

function Radar({ hunter }: { hunter: Hunter }) {
  const size = 190
  const c = size / 2
  const R = 64
  const max = Math.max(20, Math.ceil(Math.max(...ATTRS.map((a) => hunter.attrs[a.key])) / 5) * 5)
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
    return [c + Math.cos(a) * r, c + 6 + Math.sin(a) * r]
  }
  const ring = (f: number) => ATTRS.map((_, i) => pt(i, R * f).join(',')).join(' ')
  const value = ATTRS.map((a, i) => pt(i, (R * hunter.attrs[a.key]) / max).join(',')).join(' ')
  return (
    <svg className="ev-radar" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Radar des attributs">
      {[1 / 3, 2 / 3, 1].map((f) => (
        <polygon key={f} points={ring(f)} fill="none" stroke="#3FB8FF" strokeOpacity={f === 1 ? 0.45 : 0.18} />
      ))}
      {ATTRS.map((_, i) => {
        const [x, y] = pt(i, R)
        return <line key={i} x1={c} y1={c + 6} x2={x} y2={y} stroke="#3FB8FF" strokeOpacity={0.18} />
      })}
      <polygon points={value} fill="rgba(63,184,255,.22)" stroke="#8FDBFF" strokeWidth={1.6} />
      {ATTRS.map((a, i) => {
        const [x, y] = pt(i, (R * hunter.attrs[a.key]) / max)
        return <circle key={a.key} cx={x} cy={y} r={3} fill={a.color} />
      })}
      {ATTRS.map((a, i) => {
        const [x, y] = pt(i, R + 17)
        return (
          <text key={a.key} x={x} y={y + 4} textAnchor="middle" className="ev-radar-label" fill={a.color}>
            {a.short}
          </text>
        )
      })}
    </svg>
  )
}

function StepsRing() {
  const steps = 4210
  const goal = 8000
  const r = 40
  const circ = 2 * Math.PI * r
  return (
    <svg width={100} height={100} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx={50} cy={50} r={r} fill="none" stroke="#10213A" strokeWidth={7} />
      <circle
        cx={50}
        cy={50}
        r={r}
        fill="none"
        stroke={C.success}
        strokeWidth={7}
        strokeDasharray={`${(circ * steps) / goal} ${circ}`}
        transform="rotate(-90 50 50)"
        style={{ filter: 'drop-shadow(0 0 4px rgba(61,220,151,.6))' }}
      />
    </svg>
  )
}

function StatusScreen({ hunter, quests, onSpend }: { hunter: Hunter; quests: Quest[]; onSpend: (k: AttrKey) => void }) {
  const rank = rankOf(hunter.level)
  const need = xpToNext(hunter.level)
  const daily = quests.find((q) => q.kind === 'daily')
  const dailyDone = daily ? daily.objectives.filter((o) => o.done >= o.target).length : 0
  return (
    <div className="ev-screen">
      <h1 className="ev-h1">Statut du chasseur</h1>
      <Win title="Profil" badge={`Rang ${rank}`}>
        <div className="ev-profile">
          <RankDiamond rank={rank} size={64} />
          <div className="ev-profile-id">
            <div className="ev-name">ALEX</div>
            <div className="ev-soft">{titleOf(rank)}</div>
          </div>
          <div className="ev-level">
            <span className="ev-level-label">Niv.</span>
            <span className="ev-level-num">{hunter.level}</span>
          </div>
        </div>
        <div className="ev-xp-row">
          <span className="ev-label">Expérience</span>
          <span className="ev-xp-val">
            {fmtNum(hunter.xp)} / {fmtNum(need)} XP
          </span>
        </div>
        <Bar value={hunter.xp} max={need} color={C.gold} h={8} />
      </Win>

      <div className="ev-tiles">
        <div className="ev-tile">
          <span className="ev-label">Puissance</span>
          <span className="ev-tile-num">{power(hunter)}</span>
        </div>
        <div className="ev-tile">
          <span className="ev-label">Série</span>
          <span className="ev-tile-num">
            {hunter.streak}
            <small> j</small>
          </span>
          <span className="ev-tile-sub">×{fmtMult(streakMult(hunter.streak))} XP</span>
        </div>
        <div className="ev-tile">
          <span className="ev-label">Récup.</span>
          <span className="ev-tile-num" style={{ color: C.success }}>
            82<small> %</small>
          </span>
        </div>
      </div>

      <Win title="Aujourd’hui" badge={`${dailyDone} / 3`}>
        <div className="ev-today">
          <div className="ev-ring">
            <StepsRing />
            <div className="ev-ring-txt">
              <strong>4 210</strong>
              <span>/ 8 000 pas</span>
            </div>
          </div>
          <div className="ev-today-list">
            <div className="ev-label">Quête quotidienne</div>
            <p className="ev-soft ev-small">
              {dailyDone === 3
                ? 'Achevée. Le Système est satisfait.'
                : dailyDone === 0
                  ? 'Aucun objectif accompli sur 3.'
                  : `${dailyDone} objectif${dailyDone > 1 ? 's' : ''} accompli${dailyDone > 1 ? 's' : ''} sur 3.`}
            </p>
            <div className="ev-label" style={{ marginTop: 8 }}>
              Pas du jour
            </div>
            <p className="ev-soft ev-small">Valeur fictive : le podomètre n’est pas branché.</p>
          </div>
        </div>
      </Win>

      <Win title="Attributs" badge={hunter.points > 0 ? `${hunter.points} pts` : undefined}>
        {hunter.points > 0 && (
          <div className="ev-points" role="status">
            {hunter.points} point{hunter.points > 1 ? 's' : ''} d’attribut à répartir.
          </div>
        )}
        <div className="ev-attrs">
          <Radar hunter={hunter} />
          <ul className="ev-attr-list">
            {ATTRS.map((a) => (
              <li key={a.key} className="ev-attr">
                <span className="ev-attr-dot" style={{ background: a.color }} />
                <span className="ev-attr-short" style={{ color: a.color }}>
                  {a.short}
                </span>
                <span className="ev-attr-val">{fmtDec(hunter.attrs[a.key])}</span>
                {hunter.points > 0 && (
                  <button
                    type="button"
                    className="ev-plus"
                    onClick={() => onSpend(a.key)}
                    aria-label={`Ajouter un point en ${a.label}`}
                  >
                    <Plus size={14} strokeWidth={2.6} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Win>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Quêtes
// ---------------------------------------------------------------------------

function QuestsScreen({ quests, now, onStart }: { quests: Quest[]; now: number; onStart: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const left = untilMidnight(now)
  const date = new Date(now).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="ev-screen">
      <div className="ev-quests-head">
        <div>
          <h1 className="ev-h1 ev-h1-flush">Quêtes</h1>
          <div className="ev-soft">{date}</div>
        </div>
        <div className="ev-deadline">
          <span className="ev-label">Échéance</span>
          <span className="ev-deadline-num">{fmtHMS(left)}</span>
        </div>
      </div>

      <Win accent={C.violet} title="Le Système">
        <p className={`ev-text ${open ? '' : 'ev-clamp'}`}>{SYSTEM_BRIEF}</p>
        <button type="button" className="ev-link" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Réduire' : 'Lire la suite'}
        </button>
      </Win>

      {quests.map((q) => {
        const color = KIND_COLOR[q.kind]
        return (
          <Win
            key={q.id}
            accent={color}
            title={KIND_LABEL[q.kind]}
            badge={q.completed ? 'Achevée' : q.kind === 'dungeon' ? `Rang ${q.rank}` : fmtHM(left)}
          >
            <div className="ev-quest-title">
              <RankDiamond rank={q.rank} size={40} />
              <h3>{q.title}</h3>
            </div>
            <p className="ev-soft ev-small">{q.desc}</p>
            <ul className="ev-objs">
              {q.objectives.map((o, i) => {
                const ok = o.done >= o.target
                return (
                  <li key={i} className="ev-obj">
                    <div className="ev-obj-row">
                      <span className={`ev-check ${ok ? 'is-on' : ''}`} aria-hidden="true">
                        {ok && <Check size={18} strokeWidth={3} />}
                      </span>
                      <span className="ev-obj-name">{EXERCISES[o.ex].name}</span>
                      <span className="ev-obj-count">
                        {Math.min(o.done, o.target)} / {o.target} <small>reps</small>
                      </span>
                    </div>
                    <Bar value={o.done} max={o.target} color={ok ? C.success : C.primary} />
                  </li>
                )
              })}
            </ul>
            <div className="ev-reward">+{questReward(q)} XP</div>
            {q.completed ? (
              <button type="button" className="ev-btn ev-btn-done" disabled style={acc(C.success)}>
                <Check size={18} strokeWidth={2.6} /> Quête achevée
              </button>
            ) : (
              <button type="button" className="ev-btn" style={acc(C.primary)} onClick={() => onStart(q.id)}>
                Commencer la séance
              </button>
            )}
          </Win>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Séance
// ---------------------------------------------------------------------------

function RestRing({ left, nextName, onSkip }: { left: number; nextName: string; onSkip: () => void }) {
  const r = 58
  const circ = 2 * Math.PI * r
  const frac = Math.max(0, Math.min(1, left / REST_MS))
  return (
    <div className="ev-rest" role="timer" aria-label={`Repos, ${fmtMS(left)}`}>
      <div className="ev-rest-ring">
        <svg width={140} height={140} viewBox="0 0 140 140" aria-hidden="true">
          <circle cx={70} cy={70} r={r} fill="none" stroke="#10213A" strokeWidth={6} />
          <circle
            cx={70}
            cy={70}
            r={r}
            fill="none"
            stroke={C.primary}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${circ * frac} ${circ}`}
            transform="rotate(-90 70 70)"
            className="ev-rest-arc"
          />
        </svg>
        <div className="ev-rest-txt">
          <span className="ev-label">Repos</span>
          <strong>{fmtMS(left)}</strong>
        </div>
      </div>
      <div className="ev-rest-side">
        <span className="ev-label">Prochain</span>
        <span className="ev-rest-next">{nextName}</span>
        <button type="button" className="ev-btn ev-btn-sm" style={acc(C.primary)} onClick={onSkip}>
          Passer
        </button>
      </div>
    </div>
  )
}

function SessionScreen({
  session,
  quest,
  now,
  active,
  onChange,
  onValidate,
  onClose,
  onContinue,
}: {
  session: Session
  quest: Quest
  now: number
  active: boolean
  onChange: (s: Session) => void
  onValidate: () => void
  onClose: () => void
  onContinue: () => void
}) {
  const obj = quest.objectives[session.index]
  const def = EXERCISES[obj.ex]
  const remaining = Math.max(0, obj.target - obj.done)
  const room = remaining - session.pending
  const color = KIND_COLOR[quest.kind]
  const resting = session.restUntil !== null && now < session.restUntil
  const addPending = (n: number) => onChange({ ...session, pending: Math.min(remaining, session.pending + n) })

  return (
    <div className="ev-session">
      <PhoneStatusBar />
      <header className="ev-session-head">
        <div className="ev-session-titles">
          <span className="ev-session-kind" style={{ color }}>
            {KIND_LABEL[quest.kind]}
          </span>
          <span className="ev-session-title">{quest.title}</span>
        </div>
        <span className="ev-elapsed" aria-label="Temps écoulé">
          <span className="ev-live" aria-hidden="true" />
          {fmtMS(now - session.startedAt)}
        </span>
        <button type="button" className="ev-icon-btn" onClick={onClose} aria-label="Quitter la séance">
          <X size={22} />
        </button>
      </header>

      <div className="ev-strip" role="tablist" aria-label="Objectifs de la quête">
        {quest.objectives.map((o, i) => {
          const ok = o.done >= o.target
          const cur = i === session.index
          return (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={cur}
              className={`ev-step ${ok ? 'is-done' : ''} ${cur ? 'is-cur' : ''}`}
              onClick={() => onChange({ ...session, index: i, pending: 0, restUntil: null })}
              aria-label={`Objectif ${i + 1} : ${EXERCISES[o.ex].name}${ok ? ', accompli' : ''}`}
            >
              {i + 1}
              {ok && <Check size={16} strokeWidth={2.8} />}
            </button>
          )
        })}
      </div>

      <div className="ev-stage">
        {resting ? (
          <RestRing
            left={(session.restUntil ?? 0) - now}
            nextName={def.name}
            onSkip={() => onChange({ ...session, restUntil: null })}
          />
        ) : (
          <Hologram exercise={obj.ex} active={active && !session.done} width={328} height={212} />
        )}
      </div>

      <div className="ev-ex-row">
        <h2 className="ev-ex-name">{def.name}</h2>
        <span className="ev-ex-idx">
          {session.index + 1} / {quest.objectives.length}
        </span>
      </div>
      <p className="ev-cue">{def.cue}</p>

      <div className="ev-counter">
        <span className="ev-counter-num">{Math.min(obj.done, obj.target)}</span>
        <span className="ev-counter-of">/ {obj.target} reps</span>
        {session.pending > 0 && <span className="ev-counter-pend">+{session.pending}</span>}
      </div>
      <Bar value={obj.done} max={obj.target} color={remaining === 0 ? C.success : C.primary} h={6} />
      <p className="ev-left" aria-live="polite">
        {remaining === 0 ? 'Objectif atteint.' : `Il reste ${remaining} rep${remaining > 1 ? 's' : ''}.`}
      </p>

      <div className="ev-controls">
        <div className="ev-row3">
          <button type="button" className="ev-key" disabled={room <= 0} onClick={() => addPending(5)}>
            +5
          </button>
          <button type="button" className="ev-key" disabled={room <= 0} onClick={() => addPending(10)}>
            +10
          </button>
          <button
            type="button"
            className="ev-key ev-key-accent"
            disabled={room <= 0}
            onClick={() => onChange({ ...session, pending: remaining })}
          >
            Le reste
          </button>
        </div>
        <div className="ev-row2">
          <button
            type="button"
            className="ev-pending"
            onClick={() => onChange({ ...session, pending: 0 })}
            disabled={session.pending === 0}
            aria-label={`${session.pending} répétitions en attente, toucher pour effacer`}
          >
            <strong>{session.pending}</strong> reps
          </button>
          <button
            type="button"
            className="ev-btn ev-validate"
            style={acc(C.primary)}
            disabled={session.pending === 0}
            onClick={onValidate}
          >
            Valider la série
          </button>
        </div>
        <button type="button" className="ev-btn ev-btn-system" style={acc(C.violet)} disabled>
          <ScanLine size={20} /> Faire compter par le Système
        </button>
        <p className="ev-cam-note">Caméra non disponible dans la démo</p>
      </div>

      {session.done && (
        <div className="ev-notice-back">
          <Win accent={C.gold} title="Quête achevée" badge={`Rang ${quest.rank}`} className="ev-notice">
            <p className="ev-notice-quest">{quest.title}</p>
            <div className="ev-notice-xp">+{session.done.total} XP</div>
            <ul className="ev-notice-lines">
              <li>
                <span>Répétitions</span>
                <span>+{Math.round(session.done.repXp)} XP</span>
              </li>
              <li>
                <span>Récompense de quête</span>
                <span>+{session.done.reward} XP</span>
              </li>
              <li>
                <span>Bonus de série ×{fmtMult(streakMult(START_HUNTER.streak))}</span>
                <span>+{session.done.bonus} XP</span>
              </li>
            </ul>
            {session.done.levels > 0 && (
              <div className="ev-levelup">
                <div className="ev-levelup-title">Niveau supérieur</div>
                <div className="ev-levelup-num">
                  Niv. {session.done.level - session.done.levels} → {session.done.level}
                </div>
                <div className="ev-levelup-pts">{session.done.levels * 3} points d’attribut à répartir</div>
              </div>
            )}
            <button type="button" className="ev-btn" style={acc(C.gold)} onClick={onContinue} autoFocus>
              Continuer
            </button>
          </Win>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Système, Archives, Course
// ---------------------------------------------------------------------------

function SystemScreen({ messages }: { messages: SysMessage[] }) {
  return (
    <div className="ev-screen">
      <h1 className="ev-h1">Le Système</h1>
      <p className="ev-note">
        Journal du Système. Dans cette démo, les messages sont pré-écrits : aucune IA ne répond.
      </p>
      {messages.map((m) => (
        <Win key={m.id} accent={C.violet} title={m.title} badge={m.when}>
          <p className="ev-text">{m.text}</p>
        </Win>
      ))}
    </div>
  )
}

function ArchivesScreen({ entries }: { entries: ArchiveEntry[] }) {
  const total = entries.reduce((s, e) => s + e.xp, 0)
  return (
    <div className="ev-screen">
      <h1 className="ev-h1">Archives</h1>
      <div className="ev-tiles ev-tiles-2">
        <div className="ev-tile">
          <span className="ev-label">Séances</span>
          <span className="ev-tile-num">{entries.length}</span>
        </div>
        <div className="ev-tile">
          <span className="ev-label">XP gagnée</span>
          <span className="ev-tile-num" style={{ color: C.gold }}>
            {fmtNum(total)}
          </span>
        </div>
      </div>
      <Win title="Historique" badge={`${entries.length}`}>
        <ul className="ev-log">
          {entries.map((e) => {
            const color = e.kind === 'partial' ? '#5F7696' : KIND_COLOR[e.kind]
            return (
              <li key={e.id} className="ev-log-item" style={acc(color)}>
                <div className="ev-log-top">
                  <span className="ev-log-kind">{e.kind === 'partial' ? 'Séance interrompue' : KIND_LABEL[e.kind]}</span>
                  <span className="ev-log-when">{e.when}</span>
                </div>
                <div className="ev-log-title">{e.title}</div>
                <div className="ev-log-bottom">
                  <span className="ev-soft ev-small">{e.detail}</span>
                  <span className="ev-log-xp">+{e.xp} XP</span>
                </div>
              </li>
            )
          })}
        </ul>
      </Win>
    </div>
  )
}

function RunScreen() {
  return (
    <div className="ev-screen">
      <h1 className="ev-h1">Course</h1>
      <Win accent={C.warn} title="Module absent">
        <div className="ev-run">
          <Footprints size={40} color={C.warn} strokeWidth={1.6} />
          <p className="ev-text">Le suivi de course n’est pas dans cette mini-version.</p>
          <p className="ev-soft ev-small">
            Dans l’application, cet onglet suit les sorties à pied. Ici, les quêtes de renforcement suffisent à faire
            progresser Alex.
          </p>
        </div>
      </Win>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------

const TABS: { id: Tab; label: string; Icon: typeof Activity }[] = [
  { id: 'statut', label: 'Statut', Icon: Activity },
  { id: 'quetes', label: 'Quêtes', Icon: ScrollText },
  { id: 'course', label: 'Course', Icon: Footprints },
  { id: 'systeme', label: 'Système', Icon: Sparkles },
  { id: 'archives', label: 'Archives', Icon: Archive },
]

export default function Demo({ width, height, active }: DemoProps) {
  const [tab, setTab] = useState<Tab>('quetes')
  const [hunter, setHunter] = useState<Hunter>(START_HUNTER)
  const [quests, setQuests] = useState<Quest[]>(START_QUESTS)
  const [session, setSession] = useState<Session | null>(null)
  const [archives, setArchives] = useState<ArchiveEntry[]>(START_ARCHIVES)
  const [messages, setMessages] = useState<SysMessage[]>(START_MESSAGES)
  const [unread, setUnread] = useState(0)
  const now = useNow(active)

  const go = (t: Tab) => {
    setTab(t)
    if (t === 'systeme') setUnread(0)
  }

  const start = (id: string) => {
    const q = quests.find((x) => x.id === id)
    if (!q) return
    const first = q.objectives.findIndex((o) => o.done < o.target)
    setSession({
      questId: id,
      index: Math.max(0, first),
      pending: 0,
      startedAt: Date.now(),
      restUntil: null,
      repXp: 0,
      levels: 0,
      done: null,
    })
  }

  const validate = () => {
    if (!session) return
    const q = quests.find((x) => x.id === session.questId)
    if (!q) return
    const obj = q.objectives[session.index]
    const qty = Math.min(session.pending, obj.target - obj.done)
    if (qty <= 0) return
    const objectives = q.objectives.map((o, i) => (i === session.index ? { ...o, done: o.done + qty } : o))
    const gains = attrGain(obj.ex, qty)
    const attrs = { ...hunter.attrs }
    for (const k of Object.keys(gains) as AttrKey[]) attrs[k] += gains[k] ?? 0
    const repGain = EXERCISES[obj.ex].xp * qty
    let { hunter: h, levels } = addXp({ ...hunter, attrs }, repGain)
    const repXp = session.repXp + repGain
    levels += session.levels
    const allDone = objectives.every((o) => o.done >= o.target)
    const newMsgs: SysMessage[] = []

    if (allDone) {
      const reward = questReward(q)
      const bonus = Math.round(reward * (streakMult(h.streak) - 1))
      const r2 = addXp(h, reward + bonus)
      h = r2.hunter
      levels += r2.levels
      const total = Math.round(repXp) + reward + bonus
      setQuests(quests.map((x) => (x.id === q.id ? { ...x, objectives, completed: true } : x)))
      setArchives([
        {
          id: `v${Date.now()}`,
          when: `Aujourd’hui · ${clock()}`,
          kind: q.kind,
          title: q.title,
          detail: objectives.map((o) => `${EXERCISES[o.ex].name} ${o.target}`).join(' · '),
          xp: total,
        },
        ...archives,
      ])
      newMsgs.push({
        id: `mq${Date.now()}`,
        when: clock(),
        title: 'Quête achevée',
        text: `« ${q.title} » est validée. ${total} points d’expérience sont versés à ton profil.`,
      })
      if (levels > 0)
        newMsgs.push({
          id: `ml${Date.now()}`,
          when: clock(),
          title: 'Niveau supérieur',
          text: `Tu atteins le niveau ${h.level}. ${levels * 3} points d’attribut t’attendent dans ton statut.`,
        })
      setSession({ ...session, pending: 0, repXp, levels, restUntil: null, done: { repXp, reward, bonus, total, levels, level: h.level } })
    } else {
      setQuests(quests.map((x) => (x.id === q.id ? { ...x, objectives } : x)))
      const finished = objectives[session.index].done >= objectives[session.index].target
      let index = session.index
      let restUntil: number | null = null
      if (finished) {
        for (let k = 1; k <= objectives.length; k++) {
          const j = (session.index + k) % objectives.length
          if (objectives[j].done < objectives[j].target) {
            index = j
            break
          }
        }
        restUntil = Date.now() + REST_MS
      }
      setSession({ ...session, pending: 0, repXp, levels, index, restUntil })
    }
    setHunter(h)
    if (newMsgs.length) {
      setMessages([...newMsgs.reverse(), ...messages])
      setUnread(unread + newMsgs.length)
    }
  }

  const close = () => {
    if (session && !session.done && session.repXp > 0) {
      const q = quests.find((x) => x.id === session.questId)
      setArchives([
        {
          id: `p${Date.now()}`,
          when: `Aujourd’hui · ${clock()}`,
          kind: 'partial',
          title: q?.title ?? 'Séance',
          detail: 'Quête non achevée : les répétitions comptent quand même.',
          xp: Math.round(session.repXp),
        },
        ...archives,
      ])
    }
    setSession(null)
    setTab('quetes')
  }

  const spend = (k: AttrKey) => {
    if (hunter.points <= 0) return
    setHunter({ ...hunter, points: hunter.points - 1, attrs: { ...hunter.attrs, [k]: hunter.attrs[k] + 1 } })
  }

  const quest = session ? quests.find((q) => q.id === session.questId) : undefined

  return (
    <div className="ev-root" style={{ width, height }}>
      {session && quest ? (
        <SessionScreen
          session={session}
          quest={quest}
          now={now}
          active={active}
          onChange={setSession}
          onValidate={validate}
          onClose={close}
          onContinue={() => {
            setSession(null)
            setTab('statut')
          }}
        />
      ) : (
        <>
          <PhoneStatusBar />
          <main className="ev-main">
            {tab === 'statut' && <StatusScreen hunter={hunter} quests={quests} onSpend={spend} />}
            {tab === 'quetes' && <QuestsScreen quests={quests} now={now} onStart={start} />}
            {tab === 'course' && <RunScreen />}
            {tab === 'systeme' && <SystemScreen messages={messages} />}
            {tab === 'archives' && <ArchivesScreen entries={archives} />}
          </main>
          <nav className="ev-tabs" aria-label="Navigation">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`ev-tab ${tab === id ? 'is-on' : ''}`}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <span className="ev-tab-icon">
                  <Icon size={20} strokeWidth={tab === id ? 2.2 : 1.8} />
                  {id === 'systeme' && unread > 0 && <span className="ev-tab-dot" aria-label={`${unread} nouveaux messages`} />}
                </span>
                {label}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  )
}

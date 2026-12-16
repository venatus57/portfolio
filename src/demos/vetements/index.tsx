import '@fontsource-variable/inter-tight'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './vetements.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Check,
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  Search,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react'
import type { DemoProps } from '../types'
import { PhoneStatusBar } from '../../shell/PhoneStatusBar'
import {
  CATEGORY_LABEL,
  COLORS,
  OCCASIONS,
  WARDROBE,
  WEATHERS,
  type Category,
  type Item,
  type Occasion,
  type WeatherIcon,
} from './data'
import { computeOutfits, deg, fr2, outfitPieces, pairScore, pairShare, type Outfit } from './engine'
import { Garment } from './garments'
import { Mannequin, type TrySelection } from './Mannequin'

type Tab = 'today' | 'dressing' | 'tryon' | 'advice'

const ICON = { size: 18, strokeWidth: 1.6 }

function WeatherGlyph({ icon, size = 18 }: { icon: WeatherIcon; size?: number }) {
  const p = { size, strokeWidth: 1.6, 'aria-hidden': true }
  if (icon === 'pluie') return <CloudRain {...p} />
  if (icon === 'nuage') return <Cloud {...p} />
  if (icon === 'eclaircies') return <CloudSun {...p} />
  if (icon === 'soleil') return <Sun {...p} />
  return <Snowflake {...p} />
}

function Hanger({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 7.5a2.2 2.2 0 1 1 2.2-2.2c0 1.2-.9 1.6-1.6 2.1-.4.3-.6.6-.6 1.1v.6" />
      <path d="M12 9.1 3.4 15.2c-.9.6-.5 2 .6 2h16c1.1 0 1.5-1.4.6-2L12 9.1Z" />
    </svg>
  )
}

const ownedOf = (items: Item[]) => items.filter((i) => i.status === 'dispo' || i.status === 'lavage')

function lastWornLabel(i: Item) {
  if (i.lastWorn === null) return 'Jamais'
  if (i.lastWorn === 0) return 'Aujourd’hui'
  if (i.lastWorn === 1) return 'Hier'
  return `Il y a ${i.lastWorn} j`
}

const euro = (v: number) => v.toFixed(2).replace('.', ',') + ' €'

function selectionOf(o?: Outfit): TrySelection {
  if (!o) return {}
  return { top: o.mid ?? o.base, outer: o.outer, bottom: o.bottom, shoes: o.shoes }
}

function Tile({ item, badge }: { item: Item; badge?: ReactNode }) {
  return (
    <span className="vt-tile">
      <Garment item={item} />
      {badge}
    </span>
  )
}

// ------------------------------------------------------------------ Aujourd'hui

function TodayScreen(props: {
  items: Item[]
  occasion: Occasion
  setOccasion: (o: Occasion) => void
  wIdx: number
  cycleWeather: () => void
  outfits: Outfit[]
  oIdx: number
  setOIdx: (i: number) => void
  worn: boolean
  onWear: () => void
  onTry: () => void
}) {
  const { occasion, setOccasion, wIdx, cycleWeather, outfits, oIdx, setOIdx, worn, onWear, onTry } = props
  const now = new Date()
  const dateLabel = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()
  const hello = now.getHours() >= 18 ? 'Bonsoir Alex' : 'Bonjour Alex'
  const w = WEATHERS[wIdx]
  const o = outfits[oIdx]

  return (
    <>
      <header className="vt-today-head">
        <div>
          <p className="vt-eyebrow">{dateLabel}</p>
          <h1 className="vt-hello">{hello}</h1>
        </div>
        <span className="vt-avatar" aria-label="Profil d’Alex">
          A
        </span>
      </header>

      <button type="button" className="vt-weather vt-press" onClick={cycleWeather} aria-label={`Météo d’exemple : ${w.label}. Changer de météo`}>
        <div className="vt-weather-top">
          <div>
            <p className="vt-weather-place">{w.place}</p>
            <p className="vt-weather-temp">{deg(w.temp)}</p>
          </div>
          <div className="vt-weather-side">
            <span className="vt-weather-label">
              <WeatherGlyph icon={w.icon} size={20} /> {w.label}
            </span>
            <span>Ressenti {deg(w.apparent)}</span>
            <span>
              {deg(w.min)} / {deg(w.max)}
            </span>
          </div>
        </div>
        <div className="vt-weather-stats">
          <span>
            <Droplets size={14} strokeWidth={1.6} aria-hidden /> Pluie {w.rain} %
          </span>
          <span>
            <Wind size={14} strokeWidth={1.6} aria-hidden /> {w.wind} km/h
          </span>
          <span>
            <Sun size={14} strokeWidth={1.6} aria-hidden /> UV {w.uv}
          </span>
        </div>
        <div className="vt-hours">
          {w.hours.map((h) => (
            <span key={h.hour} className="vt-hour">
              <span className="vt-hour-h">{h.hour}h</span>
              <WeatherGlyph icon={h.icon} size={16} />
              <span className="vt-hour-t">{deg(h.temp)}</span>
              <span className="vt-hour-r">{h.rain} %</span>
            </span>
          ))}
        </div>
        <p className="vt-weather-foot">Météo d’exemple · touche pour en changer</p>
      </button>

      <p className="vt-eyebrow vt-section">Occasion</p>
      <div className="vt-chips vt-bleed" role="group" aria-label="Occasion">
        {OCCASIONS.map((oc) => (
          <button key={oc} type="button" className="vt-chip" aria-pressed={oc === occasion} onClick={() => setOccasion(oc)}>
            {oc}
          </button>
        ))}
      </div>

      {o ? (
        <section className="vt-outfit" aria-label="Ta tenue du jour">
          <h2 className="vt-card-title">Ta tenue du jour</h2>
          <p className="vt-outfit-sub">
            {occasion} · chaleur {fr2(o.clo)} clo · cible {fr2(o.target)}
          </p>
          <div className="vt-grid3">
            {outfitPieces(o).map((i) => (
              <div key={i.id} className="vt-piece">
                <Tile item={i} />
                <span className="vt-piece-name">{i.name}</span>
              </div>
            ))}
          </div>
          <ul className="vt-reasons">
            {o.reasons.map((r) => (
              <li key={r}>→ {r}</li>
            ))}
          </ul>
          {o.tips.length > 0 && (
            <div className="vt-tips">
              {o.tips.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          )}
          <div className="vt-row2">
            <button type="button" className="vt-btn vt-btn-primary" onClick={onWear} disabled={worn}>
              {worn ? (
                <>
                  <Check {...ICON} aria-hidden /> Portée
                </>
              ) : (
                'Je porte ça'
              )}
            </button>
            <button type="button" className="vt-btn vt-btn-secondary" onClick={() => setOIdx((oIdx + 1) % outfits.length)} disabled={outfits.length < 2}>
              Autre tenue
            </button>
          </div>
          <button type="button" className="vt-btn vt-btn-ghost vt-btn-full" onClick={onTry}>
            Voir cette tenue sur moi
          </button>
        </section>
      ) : (
        <section className="vt-outfit">
          <h2 className="vt-card-title">Rien de prêt</h2>
          <p className="vt-outfit-sub">Trop de pièces au lavage pour cette occasion.</p>
        </section>
      )}

      {outfits.length > 1 && (
        <>
          <p className="vt-eyebrow vt-section">Autres idées</p>
          <div className="vt-ideas vt-bleed">
            {outfits.map((x, i) =>
              i === oIdx ? null : (
                <button key={x.key} type="button" className="vt-idea vt-press" onClick={() => setOIdx(i)}>
                  <span className="vt-idea-tiles">
                    {[x.outer ?? x.mid ?? x.base, x.mid && x.outer ? x.mid : x.base, x.bottom, x.shoes ?? x.bottom].map((p, k) => (
                      <span key={k} className="vt-idea-tile">
                        <Garment item={p} />
                      </span>
                    ))}
                  </span>
                  <span className="vt-idea-name">{(x.outer ?? x.mid ?? x.base).name}</span>
                  <span className="vt-idea-meta">
                    avec {x.bottom.name.toLowerCase()} · {fr2(x.clo)} clo
                  </span>
                </button>
              ),
            )}
          </div>
        </>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Dressing

type StatusTab = 'mine' | 'dispo' | 'lavage'
const CATS: Category[] = ['HAUT', 'BAS', 'VESTE', 'CHAUSSURES', 'ACCESSOIRE']

function DressingScreen({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category | 'ALL'>('ALL')
  const [st, setSt] = useState<StatusTab>('mine')
  const owned = ownedOf(items)
  const byStatus = owned.filter((i) => (st === 'mine' ? true : i.status === st))
  const needle = q.trim().toLowerCase()
  const searched = byStatus.filter((i) => {
    if (!needle) return true
    const hay = [i.name, i.brand, i.fabric, i.type, COLORS[i.color].fr].join(' ').toLowerCase()
    return hay.includes(needle)
  })
  const shown = searched.filter((i) => cat === 'ALL' || i.category === cat)
  const count = (c: Category) => searched.filter((i) => i.category === c).length

  return (
    <>
      <p className="vt-eyebrow">{owned.length} pièces</p>
      <h1 className="vt-h1">Dressing</h1>
      <label className="vt-search">
        <Search {...ICON} aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, marque, tissu, couleur…" aria-label="Rechercher une pièce" />
        {q && (
          <button type="button" className="vt-search-clear" onClick={() => setQ('')} aria-label="Effacer">
            <X size={16} strokeWidth={1.6} />
          </button>
        )}
      </label>
      <div className="vt-chips vt-bleed" role="group" aria-label="Catégorie">
        <button type="button" className="vt-chip" aria-pressed={cat === 'ALL'} onClick={() => setCat('ALL')}>
          Tout · {searched.length}
        </button>
        {CATS.map((c) => (
          <button key={c} type="button" className="vt-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {CATEGORY_LABEL[c]} · {count(c)}
          </button>
        ))}
      </div>
      <div className="vt-status" role="tablist" aria-label="Statut">
        {(
          [
            ['mine', 'Mes pièces'],
            ['dispo', 'Disponibles'],
            ['lavage', 'Au lavage'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={st === k} className="vt-status-tab" onClick={() => setSt(k)}>
            {l}
            <span className="vt-status-n">{k === 'mine' ? owned.length : owned.filter((i) => i.status === k).length}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="vt-empty">Aucune pièce ne correspond.</p>
      ) : (
        <div className="vt-grid3 vt-dress-grid">
          {shown.map((i) => (
            <button key={i.id} type="button" className="vt-dress-item vt-press" onClick={() => onOpen(i.id)}>
              <Tile
                item={i}
                badge={
                  <>
                    <span className="vt-badge">{i.wears}×</span>
                    {i.status === 'lavage' && <span className="vt-badge vt-badge-wash">Lavage</span>}
                  </>
                }
              />
              <span className="vt-piece-name">{i.name}</span>
              <span className="vt-piece-meta">
                {i.brand} · {i.type}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  )
}

function ItemSheet({ item, onClose, onWear, onWash }: { item: Item; onClose: () => void; onWear: () => void; onWash: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => closeRef.current?.focus(), [])
  const cpw = item.price && item.wears ? euro(item.price / item.wears) : null
  return (
    <div className="vt-sheet-wrap" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <button type="button" className="vt-scrim" aria-label="Fermer la fiche" onClick={onClose} tabIndex={-1} />
      <div className="vt-sheet" role="dialog" aria-modal="true" aria-label={item.name}>
        <span className="vt-grab" aria-hidden />
        <button ref={closeRef} type="button" className="vt-icon-btn vt-sheet-close" onClick={onClose} aria-label="Fermer">
          <X size={18} strokeWidth={1.6} />
        </button>
        <div className="vt-sheet-head">
          <span className="vt-tile vt-sheet-tile">
            <Garment item={item} />
          </span>
          <div className="vt-sheet-id">
            <p className="vt-eyebrow">{item.type}</p>
            <h2 className="vt-card-title">{item.name}</h2>
            <p className="vt-sheet-line">
              {item.brand} · Taille {item.size} · {item.fit} · {item.fabric}
            </p>
            <span className="vt-swatch">
              <i style={{ background: COLORS[item.color].hex }} /> {COLORS[item.color].fr}
            </span>
          </div>
        </div>
        <div className="vt-stats">
          <div>
            <span className="vt-stat-v">{item.wears}×</span>
            <span className="vt-stat-l">Portée</span>
          </div>
          <div>
            <span className="vt-stat-v">{lastWornLabel(item)}</span>
            <span className="vt-stat-l">Dernière fois</span>
          </div>
          <div>
            <span className="vt-stat-v">{cpw ?? '—'}</span>
            <span className="vt-stat-l">{cpw ? 'Coût par port' : 'Prix à compléter'}</span>
          </div>
        </div>
        <button type="button" className="vt-btn vt-btn-primary vt-btn-full" onClick={onWear} disabled={item.status === 'lavage' || item.lastWorn === 0}>
          {item.lastWorn === 0 ? 'Déjà portée aujourd’hui' : 'Je la porte aujourd’hui'}
        </button>
        <button type="button" className="vt-btn vt-btn-secondary vt-btn-full" onClick={onWash}>
          {item.status === 'lavage' ? 'Sortir du lavage' : 'Au lavage'}
        </button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Essayer

type LayerKey = 'top' | 'outer' | 'bottom' | 'shoes'
const LAYERS: { key: LayerKey; label: string }[] = [
  { key: 'top', label: 'Haut' },
  { key: 'outer', label: 'Veste' },
  { key: 'bottom', label: 'Bas' },
  { key: 'shoes', label: 'Chaussures' },
]

function TryScreen({
  items,
  sel,
  setSel,
  width,
  active,
}: {
  items: Item[]
  sel: TrySelection
  setSel: (s: TrySelection) => void
  width: number
  active: boolean
}) {
  const [layer, setLayer] = useState<LayerKey>('top')
  const ready = items.filter((i) => i.status === 'dispo' || i.status === 'lavage')
  const options = ready.filter((i) =>
    layer === 'top'
      ? i.layer === 'BASE' || i.layer === 'MID'
      : layer === 'outer'
        ? i.layer === 'OUTER'
        : layer === 'bottom'
          ? i.layer === 'BOTTOM'
          : i.layer === 'FEET',
  )
  const optional = layer === 'outer' || layer === 'shoes'
  const current = sel[layer]
  const stageW = width - 40

  return (
    <>
      <p className="vt-eyebrow">Cabine</p>
      <h1 className="vt-h1">Essayer</h1>
      <div className="vt-stage-card">
        <Mannequin selection={sel} width={stageW} height={388} active={active} />
      </div>
      <div className="vt-seg" role="tablist" aria-label="Couche">
        {LAYERS.map((l) => (
          <button key={l.key} type="button" role="tab" aria-selected={layer === l.key} className="vt-seg-btn" onClick={() => setLayer(l.key)}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="vt-try-current">
        {current ? (
          <>
            <b>{current.name}</b> · {current.brand}
          </>
        ) : (
          <>Aucune pièce</>
        )}
      </p>
      <div className="vt-strip vt-bleed" role="listbox" aria-label={`Choisir : ${LAYERS.find((l) => l.key === layer)!.label}`}>
        {optional && (
          <button type="button" role="option" aria-selected={!current} className="vt-strip-item vt-press" onClick={() => setSel({ ...sel, [layer]: undefined })}>
            <span className="vt-tile vt-tile-none">
              <X size={20} strokeWidth={1.6} aria-hidden />
            </span>
            <span className="vt-strip-name">Aucune</span>
          </button>
        )}
        {options.map((i) => (
          <button key={i.id} type="button" role="option" aria-selected={current?.id === i.id} className="vt-strip-item vt-press" onClick={() => setSel({ ...sel, [layer]: i })}>
            <Tile item={i} />
            <span className="vt-strip-name">{i.name}</span>
          </button>
        ))}
      </div>
      <button type="button" className="vt-btn vt-btn-ai vt-btn-full" disabled>
        <Sparkles {...ICON} aria-hidden /> Essayage par IA
      </button>
      <p className="vt-ai-note">IA désactivée dans la démo</p>
    </>
  )
}

// ------------------------------------------------------------------ Conseils

function AdviceScreen({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  const owned = ownedOf(items)
  const neutral = Math.round((owned.filter((i) => COLORS[i.color].neutral).length / owned.length) * 100)
  const pairs = Math.round(pairShare(items) * 100)
  const sleeping = owned
    .filter((i) => (i.lastWorn ?? 999) >= 30)
    .sort((a, b) => (b.lastWorn ?? 999) - (a.lastWorn ?? 999))
    .slice(0, 4)
  const partner = (i: Item) => {
    const pool =
      i.category === 'BAS'
        ? owned.filter((x) => x.layer === 'BASE' || x.layer === 'MID')
        : i.category === 'ACCESSOIRE'
          ? []
          : owned.filter((x) => x.layer === 'BOTTOM')
    const best = pool
      .filter((x) => x.status === 'dispo')
      .map((x) => ({ x, s: pairScore(i.color, x.color, i.category === 'VESTE' ? 'outer-bottom' : 'top-bottom') - Math.abs(x.formality - i.formality) * 0.08 }))
      .sort((a, b) => b.s - a.s)[0]
    return best?.x
  }
  const valued = owned
    .filter((i) => i.price && i.wears)
    .map((i) => ({ i, c: i.price! / i.wears }))
    .sort((a, b) => a.c - b.c)
    .slice(0, 3)
  const noPrice = owned.filter((i) => !i.price)
  const rainShoes = owned.filter((i) => i.layer === 'FEET' && i.waterproof)
  const formalShirts = owned.filter((i) => i.layer === 'BASE' && i.formality === 5)
  const gaps: { t: string; d: string }[] = []
  if (rainShoes.length <= 1)
    gaps.push({
      t: rainShoes.length ? 'Une seule paire imperméable' : 'Aucune chaussure imperméable',
      d: rainShoes.length
        ? `Les jours de pluie, tout repose sur tes ${rainShoes[0].name.toLowerCase().replace('chelsea', 'Chelsea')}. Une paire décontractée en cuir ciré prendrait le relais.`
        : 'Les jours de pluie, une paire en cuir ciré éviterait les pieds mouillés.',
    })
  if (formalShirts.length <= 1)
    gaps.push({
      t: 'Une seule chemise très habillée',
      d: 'Pour les cérémonies et les soirées, une deuxième chemise éviterait de porter toujours la même.',
    })
  const midsWarm = owned.filter((i) => i.layer === 'MID' && i.formality >= 4)
  if (midsWarm.length <= 1)
    gaps.push({ t: 'Peu de mailles habillées', d: 'Un seul pull se porte au travail. Un cardigan fin sombre irait avec tes chemises et le pantalon en laine.' })

  return (
    <>
      <p className="vt-eyebrow">Tiré de ton dressing · sans IA</p>
      <h1 className="vt-h1">Conseils</h1>
      <div className="vt-kpis">
        <div>
          <span className="vt-stat-v">{owned.length}</span>
          <span className="vt-stat-l">pièces</span>
        </div>
        <div>
          <span className="vt-stat-v">{neutral} %</span>
          <span className="vt-stat-l">neutres</span>
        </div>
        <div>
          <span className="vt-stat-v">{pairs} %</span>
          <span className="vt-stat-l">paires qui vont</span>
        </div>
      </div>

      <p className="vt-eyebrow vt-section">Peu portées</p>
      <div className="vt-list">
        {sleeping.map((i) => {
          const p = partner(i)
          return (
            <button key={i.id} type="button" className="vt-list-row vt-press" onClick={() => onOpen(i.id)}>
              <span className="vt-tile vt-tile-sm">
                <Garment item={i} />
              </span>
              <span className="vt-list-text">
                <b>{i.name}</b>
                <span>
                  Pas portée depuis {i.lastWorn} jours · {i.wears} ports
                </span>
                {p && <span className="vt-list-idea">Idée : avec {p.name.toLowerCase()} ({COLORS[p.color].fr.toLowerCase()})</span>}
              </span>
            </button>
          )
        })}
      </div>

      <p className="vt-eyebrow vt-section">Ce qui manque</p>
      <div className="vt-gaps">
        {gaps.map((g) => (
          <div key={g.t} className="vt-gap">
            <b>{g.t}</b>
            <span>{g.d}</span>
          </div>
        ))}
      </div>

      <p className="vt-eyebrow vt-section">Les mieux amorties</p>
      <div className="vt-list">
        {valued.map(({ i, c }) => (
          <button key={i.id} type="button" className="vt-list-row vt-press" onClick={() => onOpen(i.id)}>
            <span className="vt-tile vt-tile-sm">
              <Garment item={i} />
            </span>
            <span className="vt-list-text">
              <b>{i.name}</b>
              <span>
                {euro(c)} par port · {i.wears} ports
              </span>
            </span>
          </button>
        ))}
      </div>

      {noPrice.length > 0 && (
        <p className="vt-foot-note">
          Prix manquant pour {noPrice.map((i) => i.name.toLowerCase()).join(' et ')} : ajoute-le pour calculer le coût par port.
        </p>
      )}
    </>
  )
}

// ------------------------------------------------------------------ App

export default function Demo({ width, height, active }: DemoProps) {
  const [tab, setTab] = useState<Tab>('today')
  const [items, setItems] = useState<Item[]>(WARDROBE)
  const [occasion, setOccasion] = useState<Occasion>('Décontracté')
  const [wIdx, setWIdx] = useState(1)
  const [oIdx, setOIdx] = useState(0)
  const [worn, setWorn] = useState<Set<string>>(() => new Set())
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const statusKey = items.map((i) => i.status).join()
  const outfits = useMemo(
    () => computeOutfits(items, WEATHERS[wIdx], occasion, 4),
    // Seule la disponibilité change la tenue ; un port ne doit pas la remplacer sous les yeux.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [statusKey, wIdx, occasion],
  )
  const safeIdx = Math.min(oIdx, Math.max(0, outfits.length - 1))
  const outfit = outfits[safeIdx]

  const [trySel, setTrySel] = useState<TrySelection>(() => selectionOf(outfit))
  const tryDirty = useRef(false)

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2400)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tab])

  const say = (msg: string) => setToast({ id: Date.now(), msg })

  const go = (t: Tab) => {
    if (t === 'tryon' && !tryDirty.current) setTrySel(selectionOf(outfit))
    setTab(t)
  }

  const wearOutfit = () => {
    if (!outfit) return
    const ids = new Set(outfitPieces(outfit).map((i) => i.id))
    setItems((list) => list.map((i) => (ids.has(i.id) ? { ...i, wears: i.wears + 1, lastWorn: 0 } : i)))
    setWorn((s) => new Set(s).add(outfit.key))
    say(`C’est noté : ${ids.size} pièces portées aujourd’hui`)
  }

  const sheetItem = sheetId ? items.find((i) => i.id === sheetId) : undefined

  return (
    <div className="vt-app" style={{ width, height }}>
      <div className="vt-statusbar">
        <PhoneStatusBar />
      </div>
      <div className="vt-scroll" ref={scrollRef}>
        {tab === 'today' && (
          <TodayScreen
            items={items}
            occasion={occasion}
            setOccasion={(o) => {
              setOccasion(o)
              setOIdx(0)
              tryDirty.current = false
            }}
            wIdx={wIdx}
            cycleWeather={() => {
              setWIdx((i) => (i + 1) % WEATHERS.length)
              setOIdx(0)
              tryDirty.current = false
            }}
            outfits={outfits}
            oIdx={safeIdx}
            setOIdx={(i) => {
              setOIdx(i)
              tryDirty.current = false
            }}
            worn={!!outfit && worn.has(outfit.key)}
            onWear={wearOutfit}
            onTry={() => {
              tryDirty.current = false
              go('tryon')
            }}
          />
        )}
        {tab === 'dressing' && <DressingScreen items={items} onOpen={setSheetId} />}
        {tab === 'tryon' && (
          <TryScreen
            items={items}
            sel={trySel}
            setSel={(s) => {
              tryDirty.current = true
              setTrySel(s)
            }}
            width={width}
            active={active && !sheetId}
          />
        )}
        {tab === 'advice' && <AdviceScreen items={items} onOpen={setSheetId} />}
      </div>

      <nav className="vt-tabbar" aria-label="Navigation">
        {(
          [
            ['today', 'Aujourd’hui', <Sun key="i" size={20} strokeWidth={1.6} aria-hidden />],
            ['dressing', 'Dressing', <Hanger key="i" />],
            ['tryon', 'Essayer', <Sparkles key="i" size={20} strokeWidth={1.6} aria-hidden />],
            ['advice', 'Conseils', <ShoppingBag key="i" size={20} strokeWidth={1.6} aria-hidden />],
          ] as const
        ).map(([k, label, icon]) => (
          <button
            key={k}
            type="button"
            className="vt-tab"
            aria-current={tab === k ? 'page' : undefined}
            aria-label={label}
            onClick={() => go(k)}
          >
            {icon}
            {tab === k && <span className="vt-tab-label">{label}</span>}
          </button>
        ))}
      </nav>

      {toast && (
        <div key={toast.id} className="vt-toast" role="status">
          <Check size={16} strokeWidth={1.8} aria-hidden /> {toast.msg}
        </div>
      )}

      {sheetItem && (
        <ItemSheet
          item={sheetItem}
          onClose={() => setSheetId(null)}
          onWear={() => {
            setItems((list) => list.map((i) => (i.id === sheetItem.id ? { ...i, wears: i.wears + 1, lastWorn: 0 } : i)))
            say(`${sheetItem.name} : portée aujourd’hui · ${sheetItem.wears + 1}×`)
          }}
          onWash={() => {
            const toWash = sheetItem.status !== 'lavage'
            setItems((list) => list.map((i) => (i.id === sheetItem.id ? { ...i, status: toWash ? 'lavage' : 'dispo' } : i)))
            say(toWash ? `${sheetItem.name} part au lavage` : `${sheetItem.name} est de nouveau disponible`)
          }}
        />
      )}
    </div>
  )
}

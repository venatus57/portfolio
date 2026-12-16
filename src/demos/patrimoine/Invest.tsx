import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { makeSeries, RANGES } from './data'
import type { Range } from './data'
import { dateLong, dateShort, inDays, parts, signedPct } from './format'
import { AccountIcon, Badge, Card, Tile, useMoney, usePt } from './ui'

const CHART_H = 120
const PAD_Y = 10

function ChartTile() {
  const { data, today, width } = usePt()
  const m = useMoney()
  const inv = data.invest
  const [range, setRange] = useState<Range>('1M')
  const [idx, setIdx] = useState<number | null>(null)
  const dragging = useRef(false)

  const W = width - 28 - 36
  const series = useMemo(() => makeSeries(range, inv.total, today), [range, inv.total, today])

  const geo = useMemo(() => {
    let lo = Infinity
    let hi = -Infinity
    for (const p of series) {
      lo = Math.min(lo, p.v)
      hi = Math.max(hi, p.v)
    }
    const span = hi - lo || 1
    const xs = series.map((_, i) => (i / (series.length - 1)) * W)
    const ys = series.map((p) => PAD_Y + (1 - (p.v - lo) / span) * (CHART_H - PAD_Y * 2))
    const line = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('')
    const area = `${line}L${W} ${CHART_H}L0 ${CHART_H}Z`
    return { xs, ys, line, area }
  }, [series, W])

  const first = series[0].v
  const last = series[series.length - 1].v
  const rangeChange = last / first - 1
  const cur = idx === null ? null : series[idx]
  const heroValue = cur ? cur.v : inv.total
  const subGain = cur ? cur.v - first : inv.gain
  const subPct = cur ? cur.v / first - 1 : inv.gainPct

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (W / rect.width)
    const k = Math.round((Math.min(Math.max(x, 0), W) / W) * (series.length - 1))
    setIdx(k)
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const base = idx ?? series.length - 1
    setIdx(Math.min(series.length - 1, Math.max(0, base + (e.key === 'ArrowRight' ? 1 : -1))))
  }

  const chipLeft = cur ? Math.min(Math.max(geo.xs[idx!] - 46, 0), W - 92) : 0

  return (
    <Tile tone="violet" className="pt-tile--static">
      <div className="pt-tile-top">
        <p className="pt-tile-label">Valeur de tes placements</p>
        <span className="pt-pill">
          {signedPct(rangeChange)} · {range}
        </span>
      </div>
      <p className="pt-hero">{m(heroValue, false)}</p>
      <p className="pt-tile-sub">
        {m(subGain, true, true)} ({signedPct(subPct)}) {cur ? `depuis le ${range === "1A" || range === "Max" ? dateLong(series[0].date) : dateShort(series[0].date)}` : "depuis l'achat"}
      </p>

      <div className="pt-chart-wrap" style={{ height: CHART_H + 24 }}>
        <div className="pt-chart-strip">
          {cur ? (
            <span className="pt-chart-chip" style={{ left: chipLeft }}>
              {dateLong(cur.date)}
            </span>
          ) : (
            <span className="pt-chart-hint">Glisse sur la courbe pour explorer</span>
          )}
        </div>
        <div
          className="pt-chart"
          style={{ width: W, height: CHART_H }}
          tabIndex={0}
          role="img"
          aria-label={`Courbe de la valeur de tes placements sur ${range}. Flèches gauche et droite pour parcourir.`}
          onPointerDown={(e) => {
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            pick(e)
          }}
          onPointerMove={(e) => {
            if (dragging.current) pick(e)
          }}
          onPointerUp={() => {
            dragging.current = false
            setIdx(null)
          }}
          onPointerCancel={() => {
            dragging.current = false
            setIdx(null)
          }}
          onKeyDown={onKey}
          onBlur={() => setIdx(null)}
        >
          <svg width={W} height={CHART_H} viewBox={`0 0 ${W} ${CHART_H}`} aria-hidden="true">
            <path d={geo.area} fill="#6E57E6" opacity="0.55" />
            <path d={geo.line} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {cur && (
              <>
                <line x1={geo.xs[idx!]} x2={geo.xs[idx!]} y1="0" y2={CHART_H} stroke="#fff" strokeWidth="1.5" />
                <circle cx={geo.xs[idx!]} cy={geo.ys[idx!]} r="6" fill="#fff" stroke="#4B2FD6" strokeWidth="3" />
              </>
            )}
          </svg>
        </div>
      </div>

      <div className="pt-ranges" role="group" aria-label="Période">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            className={`pt-range ${r === range ? 'is-on' : ''}`}
            aria-pressed={r === range}
            onClick={() => {
              setRange(r)
              setIdx(null)
            }}
          >
            {r}
          </button>
        ))}
      </div>
      <p className="pt-tile-sub pt-tile-sub--small">Prix mis à jour il y a 5 min</p>
    </Tile>
  )
}

export function Invest() {
  const { data, today, go } = usePt()
  const m = useMoney()
  const inv = data.invest

  return (
    <>
      <header className="pt-head">
        <h1 className="pt-screen-title">Placements</h1>
      </header>

      <ChartTile />

      <Card title="Tes comptes de placement">
        <ul className="pt-list">
          {inv.accounts.map((a) => (
            <li key={a.name} className="pt-row">
              <Badge tone={a.tone}>
                <AccountIcon kind="wallet" />
              </Badge>
              <div className="pt-row-main">
                <p className="pt-row-title">{a.name}</p>
                <p className="pt-row-sub">espèces {m(a.cash)}</p>
              </div>
              <p className="pt-row-amount">{m(a.value)}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Tes positions">
        <ul className="pt-list">
          {inv.positions.map((p) => (
            <li key={p.code} className="pt-row">
              <Badge tone="violetSoft">
                <span className="pt-mono">{p.code}</span>
              </Badge>
              <div className="pt-row-main">
                <p className="pt-row-title">{p.name}</p>
                <p className="pt-row-sub">{parts(p.parts)}</p>
              </div>
              <div className="pt-row-end">
                <p className="pt-row-amount">{m(p.value)}</p>
                <p className={`pt-row-perf ${p.gain < 0 ? 'is-loss' : 'is-gain'}`}>
                  {m(p.gain, true, true)} ({signedPct(p.perf)})
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Tile tone="mint" className="pt-tile--plan pt-tile--static">
        <p className="pt-tile-label">Ton plan d'investissement</p>
        <p className="pt-plan-name">{inv.planName}</p>
        <p className="pt-tile-sub">
          {m(inv.planAmount, false)} · chaque mois · prochain {inDays(inv.planNext, today)}
        </p>
        <button type="button" className="pt-tile-link" onClick={() => go('future')}>
          Voir ce que ça peut donner
        </button>
      </Tile>

      <div className="pt-pair">
        <Card className="pt-half pt-half--card">
          <p className="pt-tile-label pt-tile-label--ink">Dividendes cette année</p>
          <p className="pt-tile-number">{m(inv.dividendsYear)}</p>
        </Card>
        <Card className="pt-half pt-half--card">
          <p className="pt-tile-label pt-tile-label--ink">Attendus sur 12 mois</p>
          <p className="pt-tile-number">{m(inv.dividendsNext)}</p>
          <p className="pt-note pt-note--tight">après impôts, estimation</p>
        </Card>
      </div>
    </>
  )
}

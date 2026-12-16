import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, PointerEvent } from 'react'
import { ANNUAL_RETURN, monteCarlo, requiredMonthly } from './projection'
import { eur, num, pct } from './format'
import { Card, Tile, smoothSegments, useMoney, usePt } from './ui'

const HORIZONS = [5, 10, 20, 30]
const CHART_H = 150
const MAX_MONTHLY = 1000

function Slider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const dragging = useRef(false)
  const p = value / MAX_MONTHLY

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    onChange(Math.round((frac * MAX_MONTHLY) / 10) * 10)
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 100 : 10
    let next = value
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next += step
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next -= step
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = MAX_MONTHLY
    else return
    e.preventDefault()
    onChange(Math.min(MAX_MONTHLY, Math.max(0, next)))
  }

  return (
    <div className="pt-slider-wrap">
      <div
        className="pt-slider"
        role="slider"
        tabIndex={0}
        aria-label="Versement par mois"
        aria-valuemin={0}
        aria-valuemax={MAX_MONTHLY}
        aria-valuenow={value}
        aria-valuetext={`${value} euros par mois`}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          pick(e)
        }}
        onPointerMove={(e) => {
          if (dragging.current) pick(e)
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={onKey}
      >
        <div className="pt-slider-track">
          <div className="pt-slider-fill" style={{ width: `${p * 100}%` }} />
        </div>
        <div className="pt-slider-thumb" style={{ left: `calc((100% - 6px) * ${p})` }} />
      </div>
      <div className="pt-slider-ends" aria-hidden="true">
        <span>0 €</span>
        <span>{num(MAX_MONTHLY, 0)} €</span>
      </div>
    </div>
  )
}

function Band({ fan, years, W }: { fan: { p10: number; p50: number; p90: number }[]; years: number; W: number }) {
  const geo = useMemo(() => {
    const top = Math.max(...fan.map((f) => f.p90)) * 1.04 || 1
    const x = (i: number) => (i / years) * (W - 6) + 3
    const y = (v: number) => CHART_H - 6 - (v / top) * (CHART_H - 14)
    const hi: [number, number][] = fan.map((f, i) => [x(i), y(f.p90)])
    const lo: [number, number][] = fan.map((f, i) => [x(i), y(f.p10)]).reverse() as [number, number][]
    const mid: [number, number][] = fan.map((f, i) => [x(i), y(f.p50)])
    const band =
      `M${hi[0][0]} ${hi[0][1]}` +
      smoothSegments(hi) +
      `L${lo[0][0]} ${lo[0][1]}` +
      smoothSegments(lo) +
      'Z'
    const line = `M${mid[0][0]} ${mid[0][1]}` + smoothSegments(mid)
    return { band, line, end: mid[mid.length - 1] }
  }, [fan, years, W])

  return (
    <svg width={W} height={CHART_H} viewBox={`0 0 ${W} ${CHART_H}`} aria-hidden="true" className="pt-band">
      <path d={geo.band} fill="#0B3A6B" opacity="0.16" />
      <path d={geo.line} fill="none" stroke="#0B3A6B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={geo.end[0]} cy={geo.end[1]} r="5" fill="#0B3A6B" />
    </svg>
  )
}

export function Future() {
  const { data, today, width } = usePt()
  const m = useMoney()
  const start = data.invest.total
  const [monthly, setMonthly] = useState(80)
  const [years, setYears] = useState(5)
  const [target, setTarget] = useState(20000)

  const W = width - 28 - 36
  const fan = useMemo(() => monteCarlo(start, monthly, years), [start, monthly, years])
  const end = fan[fan.length - 1]
  const paid = start + monthly * 12 * years
  const needed = Math.ceil(requiredMonthly(start, target, years))
  const alreadyThere = target > 0 && requiredMonthly(start, target, years) === 0
  const progress = target > 0 ? Math.min(1, start / target) : 0

  const onTarget = (e: ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 7)
    setTarget(digits ? Number(digits) : 0)
  }

  // Estimation d'impôt, volontairement approximative.
  const inv = data.invest
  const base = inv.taxGains + inv.taxDividends
  const flat = base * 0.128
  const social = base * 0.172
  const year = today.getFullYear()

  return (
    <>
      <header className="pt-head">
        <h1 className="pt-screen-title">Avenir</h1>
      </header>

      <Tile tone="sky" className="pt-tile--static">
        <p className="pt-tile-label">
          {monthly > 0 ? `Si tu continues à mettre ${eur(monthly, false)} par mois` : 'Si tu ne rajoutes rien'}
        </p>
        <p className="pt-hero" aria-live="polite">
          {m(end.p50, false)}
        </p>
        <p className="pt-tile-sub">
          dans {years} ans, entre {m(end.p10, false)} et {m(end.p90, false)} selon les marchés
        </p>

        <div className="pt-band-wrap" style={{ width: W, height: CHART_H }}>
          <Band fan={fan} years={years} W={W} />
        </div>
        <div className="pt-band-axis" aria-hidden="true">
          <span>aujourd'hui</span>
          <span>{today.getFullYear() + years}</span>
        </div>

        <Slider value={monthly} onChange={setMonthly} />

        <div className="pt-horizon" role="group" aria-label="Horizon">
          <span className="pt-horizon-label">Horizon</span>
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              className={`pt-hz ${h === years ? 'is-on' : ''}`}
              aria-pressed={h === years}
              onClick={() => setYears(h)}
            >
              {h} ans
            </button>
          ))}
        </div>

        <p className="pt-tile-sub pt-tile-sub--small">
          Dont {m(paid, false)} versés par toi. Hypothèse : {pct(ANNUAL_RETURN)} par an en moyenne ; ce n'est pas une
          promesse.
        </p>
      </Tile>

      <Card className="pt-goal">
        <p className="pt-tile-label pt-tile-label--ink">Ton objectif</p>
        <p className="pt-big">{m(target, false)}</p>
        <div className="pt-progress pt-progress--ink" role="presentation">
          <div className="pt-progress-fill" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="pt-goal-text">
          {target <= 0
            ? 'Choisis un montant pour voir ce qu’il faudrait mettre de côté.'
            : alreadyThere
              ? `Avec ce que tu as déjà, tu pourrais y arriver en ${years} ans sans rien ajouter, si le rendement moyen se vérifie.`
              : `Pour y arriver en ${years} ans, il faudrait ${m(needed, false)} par mois.`}
        </p>
        <label className="pt-field">
          <span className="pt-field-label">Montant visé</span>
          <span className="pt-field-box">
            <input
              className="pt-input"
              inputMode="numeric"
              autoComplete="off"
              value={target ? num(target, 0) : ''}
              onChange={onTarget}
              placeholder="0"
            />
            <span className="pt-field-unit">€</span>
          </span>
        </label>
      </Card>

      <Tile tone="mint" className="pt-tile--static">
        <p className="pt-tile-label">Impôts sur tes placements de {year}</p>
        <p className="pt-tax-hero">
          environ {m(flat + social, false)} <span className="pt-tag pt-tag--mint">estimation</span>
        </p>
        <ul className="pt-tax-lines">
          <li>
            <span>Gains et dividendes pris en compte</span>
            <strong>{m(base)}</strong>
          </li>
          <li>
            <span>Prélèvement forfaitaire (12,8 %)</span>
            <strong>{m(flat)}</strong>
          </li>
          <li>
            <span>Prélèvements sociaux</span>
            <strong>{m(social)}</strong>
          </li>
        </ul>
        <p className="pt-tile-sub pt-tile-sub--small">
          Estimation indicative, à titre d'exemple : le total réel dépend de ta situation et des taux en vigueur. Le PEA
          n'est pas concerné tant que tu ne retires rien.
        </p>
      </Tile>
    </>
  )
}

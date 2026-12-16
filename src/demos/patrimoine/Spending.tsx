import { useState } from 'react'
import { X } from 'lucide-react'
import type { CatId } from './data'
import { CATS } from './data'
import { dateShort, dayLabel, inDays, num, signedPct } from './format'
import { Card, CatIcon, TONE_CLASS, Tile, useMoney, usePt } from './ui'

export function Spending() {
  const { data, today } = usePt()
  const m = useMoney()
  const [filter, setFilter] = useState<CatId | null>(null)
  const [shown, setShown] = useState(8)

  const total = data.catTotals.reduce((s, c) => s + c.total, 0) || 1
  const list = data.payments.filter((p) => !filter || p.cat === filter)
  const visible = list.slice(0, shown)
  const filterLabel = CATS.find((c) => c.id === filter)?.label

  return (
    <>
      <header className="pt-head">
        <h1 className="pt-screen-title">Dépenses</h1>
      </header>

      <Tile tone="butter" className="pt-tile--static">
        <p className="pt-tile-label">Dépensé depuis le {dateShort(data.periodStart)}</p>
        <p className="pt-hero">{m(data.spent, false)}</p>
        <p className="pt-tile-sub">
          D'habitude à cette date : {m(data.usual, false)}{' '}
          <span className="pt-tag">{signedPct(data.spent / data.usual - 1, 0)}</span>
        </p>
      </Tile>

      <Card title="Où part l'argent">
        <div className="pt-stack" role="img" aria-label="Répartition des dépenses par catégorie">
          {data.catTotals.map((c) => (
            <span
              key={c.id}
              className={`pt-stack-seg ${TONE_CLASS[c.tone]}`}
              style={{ flexGrow: Math.max(c.total, 1) }}
            />
          ))}
        </div>
        <ul className="pt-list">
          {data.catTotals.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={`pt-row pt-row--btn ${filter === c.id ? 'is-on' : ''}`}
                aria-pressed={filter === c.id}
                onClick={() => {
                  setFilter(filter === c.id ? null : c.id)
                  setShown(8)
                }}
              >
                <span className={`pt-badge pt-badge--sm ${TONE_CLASS[c.tone]}`}>
                  <CatIcon id={c.id} />
                </span>
                <span className="pt-row-main">
                  <span className="pt-row-title">{c.label}</span>
                  <span className="pt-row-sub">{num((c.total / total) * 100, 0)} % des dépenses</span>
                </span>
                <span className="pt-row-amount">{m(c.total)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="pt-note">Touche une catégorie pour filtrer les paiements plus bas.</p>
      </Card>

      <Card title="Ce qui revient chaque mois">
        <ul className="pt-list">
          {data.recurring.map((r) => (
            <li key={r.label} className="pt-row pt-row--plain">
              <div className="pt-row-main">
                <p className="pt-row-title">{r.label}</p>
                <p className="pt-row-sub">
                  le {r.day} · {inDays(r.next, today)}
                </p>
              </div>
              <p className="pt-row-amount">{m(r.amount)}</p>
            </li>
          ))}
        </ul>
        <p className="pt-total">
          <span>Environ</span>
          <strong>{m(data.recurringTotal, false)} par mois</strong>
        </p>
      </Card>

      <Card
        title="Tous les paiements"
        action={
          filter ? (
            <button type="button" className="pt-chip" onClick={() => setFilter(null)}>
              {filterLabel}
              <X size={14} strokeWidth={2.5} aria-hidden="true" />
              <span className="pt-sr">Retirer le filtre</span>
            </button>
          ) : undefined
        }
      >
        <ul className="pt-list">
          {visible.map((p) => (
            <li key={p.id} className="pt-row pt-row--plain">
              <div className="pt-row-main">
                <p className="pt-row-title">{p.label}</p>
                <p className="pt-row-sub">
                  {dayLabel(p.date, today)} · {CATS.find((c) => c.id === p.cat)?.label}
                  {p.pending ? ' · en attente' : ''}
                </p>
              </div>
              <p className="pt-row-amount">{m(-p.amount, true, true)}</p>
            </li>
          ))}
        </ul>
        {shown < list.length && (
          <button type="button" className="pt-link" onClick={() => setShown(shown + 8)}>
            Voir plus
          </button>
        )}
      </Card>
    </>
  )
}

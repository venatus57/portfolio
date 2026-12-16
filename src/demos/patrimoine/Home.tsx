import { Eye, EyeOff } from 'lucide-react'
import { makeSeries } from './data'
import { dateShort, dayLabel, inDays, signedPct } from './format'
import { AccountIcon, Badge, Card, Tile, useCountUp, useMoney, usePt } from './ui'

export function Home() {
  const { data, today, hidden, go, toast, setHidden } = usePt()
  const m = useMoney()
  const shown = useCountUp(data.remaining)
  const fraction = data.remaining > 0 ? Math.min(1, shown / data.budget) : 0
  const inv = data.invest
  const month = makeSeries('1M', inv.total, today)
  const monthChange = month[month.length - 1].v / month[0].v - 1

  return (
    <>
      <header className="pt-head">
        <h1 className="pt-screen-title">Salut Alex</h1>
        <div className="pt-head-actions">
          <button
            type="button"
            className="pt-round pt-round--white pt-press"
            onClick={() => setHidden(!hidden)}
            aria-pressed={hidden}
            aria-label={hidden ? 'Afficher les montants' : 'Masquer les montants'}
          >
            {hidden ? <EyeOff size={22} /> : <Eye size={22} />}
          </button>
          <button
            type="button"
            className="pt-round pt-round--soft pt-press"
            onClick={() => toast("C'est le profil d'Alex, un utilisateur fictif.")}
            aria-label="Profil"
          >
            A
          </button>
        </div>
      </header>

      <Tile tone="butter" className="pt-tile--static">
        <p className="pt-tile-label">Il te reste</p>
        <p className="pt-hero" aria-label={m(data.remaining, false)}>
          {m(shown, false)}
        </p>
        <p className="pt-tile-sub">
          jusqu'au {dateShort(data.periodEnd)} · environ {m(data.perDay, false)} par jour
        </p>
        <div className="pt-progress" role="presentation">
          <div className="pt-progress-fill" style={{ width: `${fraction * 100}%` }} />
        </div>
      </Tile>

      <Card title="Tes comptes">
        <ul className="pt-list">
          {data.bank.map((a) => (
            <li key={a.name} className="pt-row">
              <Badge tone={a.tone}>
                <AccountIcon kind={a.icon} />
              </Badge>
              <div className="pt-row-main">
                <p className="pt-row-title">{a.name}</p>
                <p className="pt-row-sub">{a.sub}</p>
              </div>
              <p className="pt-row-amount">{m(a.amount)}</p>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="pt-link"
          onClick={() => toast("Dans la vraie app, tu relies ton compte ici. Dans cette démo, tout est fictif.")}
        >
          Ajouter un compte
        </button>
      </Card>

      <Card
        title="Derniers paiements"
        action={
          <button type="button" className="pt-link pt-link--small" onClick={() => go('spend')}>
            Tout voir
          </button>
        }
      >
        <ul className="pt-list">
          {data.payments.slice(0, 3).map((p) => (
            <li key={p.id} className="pt-row pt-row--plain">
              <div className="pt-row-main">
                <p className="pt-row-title">{p.label}</p>
                <p className="pt-row-sub">
                  {dayLabel(p.date, today)}
                  {p.pending ? ' · en attente' : ''}
                </p>
              </div>
              <p className="pt-row-amount">{m(-p.amount, true, true)}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="pt-pair">
        <Tile tone="violet" className="pt-half" onClick={() => go('invest')} label="Ouvrir les placements">
          <span className="pt-tile-label">Tes placements</span>
          <span className="pt-tile-number">{m(inv.total, false)}</span>
          <span className="pt-pill">{signedPct(monthChange)}</span>
        </Tile>
        <Tile tone="mint" className="pt-half" onClick={() => go('future')} label="Ouvrir ton plan">
          <span className="pt-tile-label">Ton plan</span>
          <span className="pt-tile-number">{m(inv.planAmount, false)}</span>
          <span className="pt-tile-sub pt-tile-sub--small">
            le {inv.planDay} · {inDays(inv.planNext, today)}
          </span>
        </Tile>
      </div>
    </>
  )
}

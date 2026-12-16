import { useEffect, useState } from 'react'

/**
 * Barre d'état d'un téléphone (heure réelle, réseau, batterie), 28 px de haut.
 * Les démos « téléphone » la placent en haut de leurs écrans. Elle prend la
 * couleur du texte courant : régler `color` sur le parent ou passer `color`.
 */
export function PhoneStatusBar({ color }: { color?: string }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000)
    return () => window.clearInterval(id)
  }, [])

  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div
      aria-hidden="true"
      style={{
        height: 28,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 22px 0 24px',
        color,
        font: "600 12.5px/1 system-ui, 'Segoe UI', Roboto, sans-serif",
        letterSpacing: 0.2,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span>{time}</span>
      <svg width="46" height="12" viewBox="0 0 46 12" fill="currentColor">
        <path d="M0 9h2.4v3H0zM3.8 6.6h2.4V12H3.8zM7.6 3.8H10V12H7.6zM11.4 1h2.4v11h-2.4z" />
        <path d="M23 2.2c2.3 0 4.3.9 5.8 2.3l-1.2 1.3A6.6 6.6 0 0 0 23 4a6.6 6.6 0 0 0-4.6 1.8l-1.2-1.3A8.4 8.4 0 0 1 23 2.2zm0 3.5c1.3 0 2.5.5 3.4 1.3l-1.2 1.3a3.2 3.2 0 0 0-4.4 0l-1.2-1.3c.9-.8 2.1-1.3 3.4-1.3zm0 3.3c.6 0 1.1.2 1.5.6L23 11.2l-1.5-1.6c.4-.4.9-.6 1.5-.6z" />
        <rect x="32.5" y="1.5" width="11" height="9" rx="2" fill="none" stroke="currentColor" />
        <rect x="34" y="3" width="6.5" height="6" rx="1" />
        <rect x="44.3" y="4" width="1.4" height="4" rx=".7" />
      </svg>
    </div>
  )
}

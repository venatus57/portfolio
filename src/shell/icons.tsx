import type { DemoId } from '../demos/types'

/** Icônes d'application des six projets, redessinées en SVG. */
export function AppIcon({ id }: { id: DemoId }) {
  switch (id) {
    case 'vetements':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#fff" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(0,0,0,.14)" />
          <g fill="none" stroke="#111" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16.9 12.3a3.1 3.1 0 1 1 4.7 2.7c-1 .6-1.6 1.2-1.6 2.3v.6" />
            <path d="M20 17.9 8.9 25.6c-1.4 1-.7 3.1 1 3.1h20.2c1.7 0 2.4-2.1 1-3.1L20 17.9Z" />
          </g>
        </svg>
      )
    case 'patrimoine':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#4B2FD6" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(255,255,255,.3)" />
          <rect x="9" y="9" width="10" height="13" rx="3.2" fill="#FFE08A" />
          <rect x="21" y="9" width="10" height="8" rx="3.2" fill="#CFF2DF" />
          <rect x="9" y="24" width="10" height="7" rx="3.2" fill="#FFD9C7" />
          <rect x="21" y="19" width="10" height="12" rx="3.2" fill="#D4E8FF" />
        </svg>
      )
    case 'reviewmaster':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <defs>
            <linearGradient id="pf-rm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3B82F6" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="10" fill="url(#pf-rm)" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(255,255,255,.4)" />
          <g fill="#fff">
            <rect x="9" y="23" width="4.4" height="8" rx="1.4" opacity=".5" />
            <rect x="15.2" y="19" width="4.4" height="12" rx="1.4" opacity=".7" />
            <rect x="21.4" y="15" width="4.4" height="16" rx="1.4" opacity=".85" />
            <rect x="27.6" y="10" width="4.4" height="21" rx="1.4" />
          </g>
        </svg>
      )
    case 'eveil':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#060B15" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(63,184,255,.45)" />
          <rect
            x="11.5"
            y="11.5"
            width="17"
            height="17"
            fill="rgba(63,184,255,.14)"
            stroke="#3FB8FF"
            strokeWidth="1.8"
            transform="rotate(45 20 20)"
          />
          <path d="M17.4 15.6h5.6M17.4 20h4.6M17.4 24.4h5.6M17.4 15.6v8.8" stroke="#8FDBFF" strokeWidth="1.9" strokeLinecap="square" fill="none" />
        </svg>
      )
    case 'stickbuddy':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#fff" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(0,0,0,.14)" />
          <circle cx="20.6" cy="11.2" r="3.9" fill="#0E0F12" />
          <g fill="none" stroke="#0E0F12" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.2 15.5 19.4 24" />
            <path d="M20 17.6 14.6 21.4M20 17.6l5.2 2.6 2.4-3" />
            <path d="M19.4 24 15 28.2l-.6 4M19.4 24l4.4 3.4.2 5" />
          </g>
        </svg>
      )
    case 'dualbridge':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#14161A" />
          <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke="rgba(255,255,255,.28)" />
          <path
            d="M12.6 13.5h14.8c2.5 0 4.3 1.7 4.9 4.3l1.5 7c.6 2.8-.8 4.7-2.7 4.7-1.3 0-2.3-.7-3.2-1.9l-1.7-2.3H13.8l-1.7 2.3c-.9 1.2-1.9 1.9-3.2 1.9-1.9 0-3.3-1.9-2.7-4.7l1.5-7c.6-2.6 2.4-4.3 4.9-4.3Z"
            fill="none"
            stroke="#F2F4F8"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M16.5 13.5h7" stroke="#4D8DFF" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="14.4" cy="19.6" r="1.7" fill="#F2F4F8" />
          <circle cx="25.6" cy="19.6" r="1.7" fill="#F2F4F8" />
        </svg>
      )
  }
}

export function LinkedInMark() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor" fillRule="evenodd">
      <path d="M2.2 0h11.6A2.2 2.2 0 0 1 16 2.2v11.6a2.2 2.2 0 0 1-2.2 2.2H2.2A2.2 2.2 0 0 1 0 13.8V2.2A2.2 2.2 0 0 1 2.2 0Zm.3 6.1v7h2.2v-7H2.5Zm1.1-3.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm2.7 3.5v7h2.2V9.4c0-1 .5-1.6 1.3-1.6s1.2.6 1.2 1.6v3.7h2.2V9c0-2-1-3.1-2.7-3.1-.9 0-1.6.4-2 1v-.8H6.3Z" />
    </svg>
  )
}

export function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.33.66.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.01.08-2.11 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.91.08 2.11.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.19c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  )
}

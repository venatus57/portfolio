// Dessins à plat des vêtements (pas de photos dans la démo), teintés de la
// couleur de la pièce. Repère commun : viewBox 120 × 160, pièce centrée.
import { useId } from 'react'
import { COLORS, type Item, type Kind } from './data'

/** Mélange une couleur vers le noir (t < 0) ou le blanc (t > 0). */
export function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const to = t < 0 ? 0 : 255
  const k = Math.abs(t)
  const out = ch.map((c) => Math.round(c + (to - c) * k))
  return '#' + out.map((c) => c.toString(16).padStart(2, '0')).join('')
}

// Silhouettes
const TEE = 'M42 24 Q60 34 78 24 L98 33 L110 58 L95 65 L93 58 L93 140 Q60 144 27 140 L27 58 L25 65 L10 58 L22 33 Z'
const LONG =
  'M42 22 Q60 31 78 22 L97 30 Q106 36 108 56 L113 126 L99 129 L93 70 L93 140 Q60 144 27 140 L27 70 L21 129 L7 126 L12 56 Q14 36 23 30 Z'
const COAT =
  'M40 18 Q60 24 80 18 L98 26 Q107 34 108 54 L114 128 L100 131 L94 70 L95 152 L25 152 L26 70 L20 131 L6 128 L12 54 Q13 34 22 26 Z'
const BLAZER =
  'M40 20 Q60 26 80 20 L98 28 Q107 36 108 56 L113 126 L99 129 L94 72 L95 134 L25 134 L26 72 L21 129 L7 126 L12 56 Q13 36 22 28 Z'
const BOMBER =
  'M38 26 Q60 32 82 26 L101 36 Q110 46 110 66 L112 118 L98 120 L94 76 L94 118 Q60 123 26 118 L26 76 L22 120 L8 118 L10 66 Q10 46 19 36 Z'
const PANTS = 'M31 16 L89 16 L93 72 L90 150 L66 150 L61 64 L59 64 L54 150 L30 150 L27 72 Z'
const JOGGER = 'M31 16 L89 16 L94 70 L86 138 L86 150 L66 150 L66 138 L61 62 L59 62 L54 138 L54 150 L34 150 L34 138 L26 70 Z'
const SHORT = 'M29 40 L91 40 L97 104 L65 109 L60 76 L55 109 L23 104 Z'
const HOOD = 'M38 27 Q35 6 60 5 Q85 6 82 27 Q60 37 38 27 Z'

const SNEAKER = 'M14 104 L14 88 Q15 76 30 73 L50 69 Q58 61 70 59 L84 59 Q92 61 95 71 L101 83 Q109 87 109 97 L109 104 Z'
const RUNNER = 'M12 100 L13 86 Q16 72 32 70 L52 66 Q60 56 74 56 L86 58 Q94 62 96 72 L102 82 Q111 86 111 96 L111 100 Z'
const DERBY = 'M12 102 L12 92 Q14 82 30 80 L50 76 Q62 68 78 70 L92 76 Q108 83 110 95 L110 102 Z'
const BOOT = 'M30 104 L30 40 Q30 33 37 33 L62 33 Q67 33 67 40 L67 70 Q73 77 87 81 L101 87 Q109 91 109 99 L109 104 Z'

interface Pal {
  fill: string
  line: string
  detail: string
  inner: string
  dark: boolean
}

function palette(hex: string, light: number): Pal {
  const dark = light < 0.4
  return {
    fill: hex,
    line: light > 0.85 ? '#C9C3B9' : shade(hex, dark ? -0.45 : -0.3),
    detail: dark ? 'rgba(255,255,255,0.22)' : 'rgba(18,18,17,0.2)',
    inner: shade(hex, dark ? 0.12 : -0.14),
    dark,
  }
}

function body(kind: Kind, p: Pal, g: string) {
  const stroke = { stroke: p.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  const det = { stroke: p.detail, strokeWidth: 1.2, fill: 'none', strokeLinecap: 'round' as const }
  const main = (d: string) => (
    <>
      <path d={d} fill={p.fill} {...stroke} />
      <path d={d} fill={`url(#${g})`} />
    </>
  )
  const btn = (x: number, y: number, r = 1.8) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={p.line} />

  switch (kind) {
    case 'tshirt':
      return (
        <>
          {main(TEE)}
          <path d="M44 25.5 Q60 37 76 25.5" {...det} />
          <path d="M26 60 L12 54 M94 60 L108 54" {...det} />
        </>
      )
    case 'polo':
      return (
        <>
          {main(TEE)}
          <path d="M57 31 L57 58 L63 58 L63 31" {...det} />
          {btn(60, 41)}
          {btn(60, 51)}
          <path d="M43 24 L51 40 L60 31 L69 40 L77 24 Q60 31 43 24 Z" fill={p.fill} {...stroke} />
        </>
      )
    case 'chemise':
      return (
        <>
          {main(LONG)}
          <path d="M60 31 L60 140" {...det} />
          {[50, 70, 90, 110, 128].map((y) => btn(62.5, y, 1.5))}
          <path d="M67 52 L80 52 L80 66 L67 66 Z" {...det} />
          <path d="M8 117 L21.5 120 M112 117 L98.5 120" {...det} />
          <path d="M43 22 L50 41 L60 31 L70 41 L77 22 Q60 29 43 22 Z" fill={p.fill} {...stroke} />
        </>
      )
    case 'pull':
      return (
        <>
          {main(LONG)}
          <path d="M42 22 Q60 31 78 22 Q60 40 42 22 Z" fill={p.inner} {...stroke} />
          <path d="M28 130 Q60 134 92 130" {...det} />
          {[34, 42, 50, 58, 66, 74, 82, 88].map((x) => (
            <path key={x} d={`M${x} 131.5 L${x} 140`} {...det} strokeWidth={0.8} />
          ))}
          <path d="M8 116 L21.5 119 M112 116 L98.5 119" {...det} />
          <path d="M40 46 Q42 90 40 126 M80 46 Q78 90 80 126" {...det} strokeWidth={0.8} />
        </>
      )
    case 'hoodie':
      return (
        <>
          <path d={HOOD} fill={p.fill} {...stroke} />
          {main(LONG)}
          <path d="M46 26 Q47 13 60 12 Q73 13 74 26 Q60 33 46 26 Z" fill={p.inner} {...stroke} />
          <path d="M38 100 Q60 96 82 100 L86 126 Q60 129 34 126 Z" fill="none" stroke={p.detail} strokeWidth={1.2} />
          <path d="M54 31 L52 58 M66 31 L68 58" stroke={p.line} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M28 132 Q60 136 92 132 M8 116 L21.5 119 M112 116 L98.5 119" {...det} />
        </>
      )
    case 'pantalon':
      return (
        <>
          {main(PANTS)}
          <path d="M31 26 L89 26" {...det} />
          <path d="M60 26 Q60 50 56 58" {...det} />
          <path d="M34 27 Q41 36 37 45 M86 27 Q79 36 83 45" {...det} />
          <path d="M40 16 L40 26 M80 16 L80 26 M60 16 L60 26" {...det} />
        </>
      )
    case 'jogging':
      return (
        <>
          {main(JOGGER)}
          <path d="M31 27 L89 27 M34 138 L54 138 M66 138 L86 138" {...det} />
          <path d="M56 27 L54 42 M64 27 L66 42" stroke={p.line} strokeWidth={1.3} strokeLinecap="round" />
          <path d="M28 70 L35 70 M92 70 L85 70" {...det} />
        </>
      )
    case 'short':
      return (
        <>
          {main(SHORT)}
          <path d="M29 50 L91 50 M60 50 Q60 64 57 72" {...det} />
          <path d="M33 51 Q40 58 36 66 M87 51 Q80 58 84 66" {...det} />
        </>
      )
    case 'manteau':
    case 'trench':
      return (
        <>
          {main(COAT)}
          <path d="M48 20 Q60 25 72 20 L60 76 Z" fill={p.inner} {...stroke} />
          <path d="M40 18 L45 34 L38 41 L60 80 L82 41 L75 34 L80 18" fill="none" {...stroke} />
          <path d="M60 80 L61 152" {...det} />
          {kind === 'trench' ? (
            <>
              <path d="M25.5 90 L94.5 90 L94.6 98 L25.4 98 Z" fill={p.inner} {...stroke} />
              <rect x="56" y="88.5" width="9" height="11" rx="1.5" fill="none" stroke={p.line} strokeWidth={1.4} />
              {[62, 78, 112].map((y) => (
                <g key={y}>
                  {btn(51, y)}
                  {btn(69, y)}
                </g>
              ))}
              <path d="M22 40 L40 40 M98 40 L80 40" {...det} />
            </>
          ) : (
            <>
              {[92, 110, 128].map((y) => btn(67, y, 2))}
              <path d="M32 108 L46 108 M74 108 L88 108" {...det} />
            </>
          )}
          <path d="M8 118 L20.5 121 M112 118 L99.5 121" {...det} />
        </>
      )
    case 'blazer':
      return (
        <>
          {main(BLAZER)}
          <path d="M48 22 Q60 27 72 22 L60 80 Z" fill={p.inner} {...stroke} />
          <path d="M40 20 L46 38 L39 44 L60 86 L81 44 L74 38 L80 20" fill="none" {...stroke} />
          <path d="M60 86 Q58 112 48 134 M60 86 Q62 112 72 134" {...det} />
          {btn(63, 96, 2)}
          {btn(63, 110, 2)}
          <path d="M31 108 L46 106 M74 106 L89 108 M71 56 L84 54" {...det} />
        </>
      )
    case 'bomber':
      return (
        <>
          {main(BOMBER)}
          <path d="M40 26 Q60 34 80 26 Q60 42 40 26 Z" fill={p.inner} {...stroke} />
          <path d="M60 34 L60 120" stroke={p.line} strokeWidth={1.6} />
          <path d="M27 110 Q60 115 93 110 M9 108 L22.5 110 M111 108 L97.5 110" {...det} />
          <path d="M36 70 L44 92 M84 70 L76 92" {...det} />
          <path d="M14 60 Q20 50 26 62" {...det} strokeWidth={0.8} />
        </>
      )
    case 'coupe-vent':
      return (
        <>
          <path d={HOOD} fill={p.fill} {...stroke} />
          {main(BLAZER)}
          <path d="M46 26 Q47 13 60 12 Q73 13 74 26 Q60 33 46 26 Z" fill={p.inner} {...stroke} />
          <path d="M60 30 L60 70" stroke={p.line} strokeWidth={1.6} />
          <path d="M26 126 Q60 130 94 126 M32 84 L50 84 M70 84 L88 84" {...det} />
        </>
      )
    case 'parka':
      return (
        <>
          <path d={HOOD} fill={p.fill} {...stroke} />
          {main(COAT)}
          <path d="M46 26 Q47 13 60 12 Q73 13 74 26 Q60 33 46 26 Z" fill={p.inner} {...stroke} />
          <path d="M60 30 L60 152" stroke={p.line} strokeWidth={1.6} />
          <path d="M31 96 L51 96 L51 104 L31 104 Z M69 96 L89 96 L89 104 L69 104 Z" fill={p.inner} {...stroke} />
          <path d="M31 66 L50 66 M70 66 L89 66 M26 140 Q60 144 94 140" {...det} />
          <path d="M8 118 L20.5 121 M112 118 L99.5 121" {...det} />
        </>
      )
    case 'baskets':
    case 'running':
    case 'derbies':
    case 'boots':
      return shoe(kind, p)
    case 'bonnet':
      return (
        <>
          <path d="M30 104 Q28 52 60 46 Q92 52 90 104 Z" fill={p.fill} {...stroke} />
          <path d="M30 104 Q28 52 60 46 Q92 52 90 104 Z" fill={`url(#${g})`} />
          <rect x="26" y="96" width="68" height="24" rx="6" fill={p.inner} {...stroke} />
          {[33, 40, 47, 54, 61, 68, 75, 82, 88].map((x) => (
            <path key={x} d={`M${x} 100 L${x} 116`} {...det} strokeWidth={0.9} />
          ))}
          <path d="M44 60 Q46 80 45 96 M60 50 L60 96 M76 60 Q74 80 75 96" {...det} strokeWidth={0.8} />
        </>
      )
    case 'echarpe':
      return (
        <>
          <path d="M40 24 Q60 16 80 24 L80 44 Q60 36 40 44 Z" fill={p.inner} {...stroke} />
          <path d="M46 40 L66 40 L70 138 L50 138 Z" fill={p.fill} {...stroke} />
          <path d="M60 40 L78 40 L84 124 L66 126 Z" fill={p.fill} {...stroke} />
          <path d="M60 40 L78 40 L84 124 L66 126 Z" fill={`url(#${g})`} />
          {[51, 55, 59, 63, 67].map((x) => (
            <path key={x} d={`M${x} 138 L${x} 146`} stroke={p.line} strokeWidth={1.2} strokeLinecap="round" />
          ))}
          {[68, 72, 76, 80].map((x) => (
            <path key={x} d={`M${x} 125.5 L${x + 0.6} 133`} stroke={p.line} strokeWidth={1.2} strokeLinecap="round" />
          ))}
          <path d="M48 120 L69 120 M64 108 L83 106" {...det} />
        </>
      )
    case 'lunettes':
      return (
        <>
          <path d="M16 74 Q16 68 22 68 L50 68 Q56 68 55 74 L53 88 Q52 96 44 96 L27 96 Q19 96 18 88 Z" fill={p.fill} {...stroke} />
          <path d="M104 74 Q104 68 98 68 L70 68 Q64 68 65 74 L67 88 Q68 96 76 96 L93 96 Q101 96 102 88 Z" fill={p.fill} {...stroke} />
          <path d="M55 73 Q60 68 65 73" fill="none" stroke={p.fill} strokeWidth={4} strokeLinecap="round" />
          <path d="M16 72 L8 66 M104 72 L112 66" stroke={p.fill} strokeWidth={4} strokeLinecap="round" />
          <path d="M24 74 L34 74 M72 74 L82 74" stroke="rgba(255,255,255,0.35)" strokeWidth={2} strokeLinecap="round" />
        </>
      )
  }
}

function shoe(kind: Kind, p: Pal) {
  const stroke = { stroke: p.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }
  const det = { stroke: p.detail, strokeWidth: 1.2, fill: 'none', strokeLinecap: 'round' as const }
  const sole = kind === 'baskets' || kind === 'running' ? '#ECE8E1' : '#2A2421'
  const one = (back: boolean) => {
    const fill = back ? shade(p.fill, p.dark ? 0.1 : -0.1) : p.fill
    if (kind === 'boots')
      return (
        <>
          <path d={BOOT} fill={fill} {...stroke} />
          <path d="M38 40 Q46 56 40 74 Q50 70 58 74 Q52 56 60 40 Z" fill={shade(p.fill, -0.25)} opacity={0.6} />
          <path d="M28 104 L111 104 L111 110 Q111 113 108 113 L31 113 Q28 113 28 110 Z" fill={sole} />
          <path d="M37 33 L37 26 Q37 24 39 24 L43 24 Q45 24 45 26 L45 33" fill="none" stroke={p.line} strokeWidth={1.4} />
        </>
      )
    if (kind === 'derbies')
      return (
        <>
          <path d={DERBY} fill={fill} {...stroke} />
          <path d="M50 77 Q58 72 66 71 L70 82 Q58 84 50 77 Z" fill={shade(p.fill, 0.12)} opacity={0.8} />
          <path d="M54 75 L60 79 M58 73 L64 77" stroke={p.detail} strokeWidth={1} />
          <path d="M10 102 L112 102 L112 106 Q112 108 110 108 L12 108 Q10 108 10 106 Z" fill={sole} />
          <path d="M14 108 L14 113 L32 113 L32 108 Z" fill={sole} />
        </>
      )
    if (kind === 'running')
      return (
        <>
          <path d={RUNNER} fill={fill} {...stroke} />
          <path d="M40 92 Q62 70 92 80" {...det} strokeWidth={2.2} />
          <path d="M56 64 L62 70 M61 61 L67 67 M66 59 L72 65" stroke={p.detail} strokeWidth={1.2} />
          <path d="M10 98 Q60 94 113 98 L112 106 Q110 112 100 112 L20 112 Q11 112 10 106 Z" fill={sole} stroke="#D6D2CB" strokeWidth={1} />
        </>
      )
    return (
      <>
        <path d={SNEAKER} fill={fill} {...stroke} />
        <path d="M30 90 Q60 84 92 92" {...det} />
        <path d="M54 68 L60 74 M59 65 L65 71 M64 62 L70 68" stroke={p.line} strokeWidth={1.2} />
        <path d="M12 102 L111 102 L111 108 Q111 112 107 112 L16 112 Q12 112 12 108 Z" fill={sole} stroke="#D6D2CB" strokeWidth={1} />
      </>
    )
  }
  return (
    <>
      <g transform="translate(9 -15) scale(0.94)" opacity={0.95}>
        {one(true)}
      </g>
      <g transform="translate(-4 8)">{one(false)}</g>
    </>
  )
}

export function Garment({ item, className }: { item: Pick<Item, 'kind' | 'color'>; className?: string }) {
  const g = 'vtg' + useId().replace(/:/g, '')
  const c = COLORS[item.color]
  const p = palette(c.hex, c.light)
  return (
    <svg className={className} viewBox="0 0 120 160" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#fff" stopOpacity={p.dark ? 0.1 : 0.22} />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={p.dark ? 0.18 : 0.08} />
        </linearGradient>
      </defs>
      {body(item.kind, p, g)}
    </svg>
  )
}

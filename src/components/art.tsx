/**
 * Living Letters artwork — the visual identity of the overhaul.
 * Pure inline SVG (no libraries, no image files): isometric letter cubes on
 * an open book, floating word chips and a speech bubble. Motion is CSS-only
 * (float keyframes) and already disabled under prefers-reduced-motion.
 */
function Cube({ x, y, s, letter, top, left, right, className = '' }: {
  x: number; y: number; s: number; letter: string; top: string; left: string; right: string; className?: string
}) {
  const p = (dx: number, dy: number) => `${x + dx},${y + dy}`
  return (
    <g className={className} aria-hidden="true">
      <polygon points={`${p(0, -s)} ${p(s, -s / 2)} ${p(0, 0)} ${p(-s, -s / 2)}`} fill={top} />
      <polygon points={`${p(-s, -s / 2)} ${p(0, 0)} ${p(0, s)} ${p(-s, s / 2)}`} fill={left} />
      <polygon points={`${p(0, 0)} ${p(s, -s / 2)} ${p(s, s / 2)} ${p(0, s)}`} fill={right} />
      <text x={x + s / 2} y={y + s * 0.46} textAnchor="middle" dominantBaseline="central"
        fontSize={s * 0.78} fontWeight={800} fill="#ffffff" fontFamily="Inter, system-ui, sans-serif">{letter}</text>
    </g>
  )
}

function Chip({ x, y, text, stroke, className = '' }: { x: number; y: number; text: string; stroke: string; className?: string }) {
  const w = 26 + text.length * 9.5
  return (
    <g className={className} aria-hidden="true">
      <rect x={x} y={y} width={w} height={30} rx={10} fill="#ffffff" stroke={stroke} strokeWidth="1.5" />
      <text x={x + w / 2} y={y + 16} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600}
        fill="#3f3f46" fontFamily="Inter, system-ui, sans-serif">{text}</text>
    </g>
  )
}

export function HeroArt3D({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 400" className={className} role="img"
      aria-label="مكعّبات بأحرف إنجليزية فوق كتاب مفتوح">
      {/* dotted learning path */}
      <path d="M20 356 C 150 316, 360 392, 500 330" fill="none" stroke="#99f6e4" strokeWidth="3"
        strokeLinecap="round" strokeDasharray="1 12" opacity="0.9" />
      <ellipse cx="260" cy="368" rx="176" ry="12" fill="rgba(9,9,11,0.06)" />
      {/* open book */}
      <g aria-hidden="true">
        <path d="M260 322 C 205 298, 128 292, 66 306 L66 348 C 128 334, 205 340, 260 364 Z" fill="#ffffff" stroke="#d4d4d8" strokeWidth="2" />
        <path d="M260 322 C 315 298, 392 292, 454 306 L454 348 C 392 334, 315 340, 260 364 Z" fill="#fafafa" stroke="#d4d4d8" strokeWidth="2" />
        <path d="M260 322 L260 364" stroke="#99f6e4" strokeWidth="3" />
        <path d="M92 318 C 140 308, 200 310, 238 322 M92 334 C 140 324, 200 326, 238 338" stroke="#e4e4e7" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M282 322 C 320 310, 380 308, 428 318 M282 338 C 320 326, 380 324, 428 334" stroke="#e4e4e7" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
      {/* letter cubes */}
      <Cube x={168} y={196} s={62} letter="A" top="#5eead4" left="#14b8a6" right="#0f766e" className="svg-float" />
      <Cube x={336} y={168} s={50} letter="B" top="#7dd3fc" left="#38bdf8" right="#0284c7" className="svg-float svg-float-d1" />
      <Cube x={262} y={102} s={36} letter="C" top="#fcd34d" left="#f59e0b" right="#d97706" className="svg-float svg-float-d2" />
      {/* speech bubble */}
      <g className="svg-float svg-float-d1" aria-hidden="true">
        <rect x="398" y="46" width="88" height="56" rx="16" fill="#ffffff" stroke="#bae6fd" strokeWidth="2" />
        <path d="M416 102 L416 118 L434 102 Z" fill="#ffffff" stroke="#bae6fd" strokeWidth="2" />
        <circle cx="424" cy="74" r="5" fill="#0f766e" /><circle cx="442" cy="74" r="5" fill="#0284c7" /><circle cx="460" cy="74" r="5" fill="#d97706" />
      </g>
      {/* floating word chips */}
      <Chip x={30} y={66} text="Hello" stroke="#99f6e4" className="svg-float svg-float-d2" />
      <Chip x={414} y={222} text="Read" stroke="#fde68a" className="svg-float" />
      <Chip x={40} y={238} text="Write" stroke="#bae6fd" className="svg-float svg-float-d1" />
      {/* sparkles */}
      <path d="M118 40 l3.5 9 9 3.5 -9 3.5 -3.5 9 -3.5 -9 -9 -3.5 9 -3.5 Z" fill="#0f766e" opacity="0.55" aria-hidden="true" />
      <path d="M470 150 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5 Z" fill="#d97706" opacity="0.6" aria-hidden="true" />
    </svg>
  )
}

/** Giant outlined letters used as section decoration across pages. */
export function LettersDecor({ letters, className = '' }: { letters: string; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true" dir="ltr">
      {letters.split('').map((ch, i) => (
        <span key={i} className={`decor-letter absolute ${i % 2 ? 'decor-letter-sky' : ''}`}
          style={{ fontSize: `${150 - i * 22}px`, top: `${6 + i * 26}%`, insetInlineStart: `${4 + i * 30}%`, transform: `rotate(${i % 2 ? 8 : -7}deg)` }}>{ch}</span>
      ))}
    </div>
  )
}

/* ——— Small stroke icons (24px grid, currentColor) ——— */
const iconProps = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
export const IconBook = () => (<svg {...iconProps}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 0 4 5.5v14z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></svg>)
export const IconCards = () => (<svg {...iconProps}><rect x="3" y="6" width="13" height="13" rx="2" /><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1" /></svg>)
export const IconTarget = () => (<svg {...iconProps}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></svg>)
export const IconSun = () => (<svg {...iconProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>)
export const IconMic = () => (<svg {...iconProps}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>)
export const IconChat = () => (<svg {...iconProps}><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z" /></svg>)

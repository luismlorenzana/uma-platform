import type { ReactNode } from 'react'
import { hash } from '../dice.js'
import { SHIP, spotOf } from '../places.js'

// The Homestretch, cut open, with her nose towards wherever you're going. Real art takes over through the art slots.
const roll = (...p: (string | number)[]) => hash(...p) / 4294967296
const W = 560, H = 236
type Room = { id: string; name?: string; x: number; y: number; w: number; h: number }
const room = (id: string, x: number, y: number, w: number, name = spotOf('cyberpunk', id)?.name.replace(/^The /, '')): Room => ({ id, ...(name && { name: name[0]!.toUpperCase() + name.slice(1) }), x: (x / W) * 100, y: (y / H) * 100, w: (w / W) * 100, h: (62 / H) * 100 })
/** In shares of the hull. The two nobody visits stay dark: a ship has more rooms than you need. */
export const ROOMS: readonly Room[] = [
  room('medbay', 142, 19, 104), room('garden', 251, 19, 122), room('observation', 378, 19, 118),
  room('bridge', 46, 87, 112), room('mess', 163, 87, 146), room('gym', 314, 87, 104), room('engine-room', 423, 87, 104),
  room('hangar', 118, 155, 122, 'Hangar'), room('workshop', 245, 155, 122), room('quarters', 372, 155, 110, 'Quarters'),
]

export function Hull({ lit, children, far }: { lit: ReadonlySet<string>; children?: ReactNode; far?: boolean }) {
  const hull = 'M8 118C44 66 92 12 168 8H470C520 10 548 40 552 78V160C548 200 520 224 470 228H168C92 224 44 170 8 118Z'
  return (
    <div className="ul-hull" data-far={far || undefined} data-area={SHIP}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <defs><linearGradient id="ul-steel" x2="0" y2="1"><stop stopColor="#2a3d55" /><stop offset=".5" stopColor="#17243a" /><stop offset="1" stopColor="#0e1828" /></linearGradient><linearGradient id="ul-room" x2="0" y2="1"><stop stopColor="#8a6a45" /><stop offset="1" stopColor="#3a3440" /></linearGradient></defs>
        <path d="M546 84l14-6v82l-14-6z" fill="#7df6ff" opacity=".85" /><path d={hull} fill="url(#ul-steel)" stroke="#4a6a88" strokeWidth="2" /><path d="M168 8H470" stroke="#7df6ff" strokeWidth="2.4" /><path d="M168 228H470" stroke="#ff4fa3" strokeWidth="2.4" opacity=".75" />
        {far && ROOMS.map((r) => <rect key={r.id} x={(r.x * W) / 100} y={(r.y * H) / 100} width={(r.w * W) / 100} height={62} fill={lit.has(r.id) || r.id === 'bridge' ? 'url(#ul-room)' : '#0b1422'} stroke={lit.has(r.id) || r.id === 'bridge' ? '#ffcf9a' : '#22344a'} />)}
      </svg>
      {children}
    </div>
  )
}

/** Outside the window: stars, and the world she's on, with its lights. */
export function Space({ night }: { night?: boolean }) {
  return (
    <svg className="ul-street" viewBox="0 0 844 390" preserveAspectRatio="xMinYMax slice" aria-hidden>
      <defs><radialGradient id="ul-world" cx=".62" cy=".2" r=".9"><stop stopColor="#33506e" /><stop offset=".55" stopColor="#152136" /><stop offset="1" stopColor="#0a101c" /></radialGradient><linearGradient id="ul-dark-sky" x2="1" y2="1"><stop stopColor="#0a1322" /><stop offset=".6" stopColor="#070b14" /><stop offset="1" stopColor={night ? '#1a0c24' : '#0b1626'} /></linearGradient></defs>
      <rect width="844" height="390" fill="url(#ul-dark-sky)" />
      {Array.from({ length: 130 }, (_, i) => <circle key={i} cx={roll('sx', i) * 844} cy={roll('sy', i) * 390} r={0.4 + roll('sr', i) * 1.1} fill={i % 9 ? '#dcefff' : '#ffd8b0'} opacity={0.2 + roll('so', i) * 0.7} />)}
      <circle cx="70" cy="640" r="352" fill="url(#ul-world)" /><circle cx="70" cy="640" r="353" fill="none" stroke="#7df6ff" strokeOpacity=".5" strokeWidth="1.6" />
      {Array.from({ length: 90 }, (_, i) => { const a = -1.75 + roll('la', i) * 1.6, r = 346 - roll('lr', i) ** 2 * 70; return <circle key={i} cx={70 + r * Math.cos(a)} cy={640 + r * Math.sin(a)} r={0.6 + roll('lz', i)} fill={['#ffcf9a', '#ff7fbd', '#8ff3ff'][i % 3]} opacity=".8" /> })}
    </svg>
  )
}

/** The line itself. It moves when somebody's on it. */
export function Wave({ live }: { live?: boolean }) {
  const d = Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${i * 5} ${(20 + (i % 2 ? 1 : -1) * (2 + 13 * Math.abs(Math.sin(i * 0.31)) * Math.abs(Math.cos(i * 0.11)))).toFixed(1)}`).join('')
  return <svg className="ul-wave" data-live={live || undefined} viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" /></svg>
}

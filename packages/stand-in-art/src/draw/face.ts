// How a mood shows: the eyes, brows and mouth, the ears that turn with it, the tilt of her head, what her hands do, and a
// small mark beside her that reads at thumbnail size.
import type { Mood } from '../ids.js'
import { burst, disc, group, line, n, oval, path } from './svg.js'

export type Hands = 'rest' | 'hip' | 'think' | 'heart' | 'clasp' | 'cross' | 'cheer' | 'laugh'
export type Mark = 'none' | 'note' | 'sparkle' | 'burst' | 'dots' | 'drop' | 'anger' | 'sweat' | 'flame' | 'puff' | 'curl' | 'glow' | 'steam' | 'heart' | 'joy' | 'zzz'
export interface Feeling {
  readonly eyes: 'open' | 'soft' | 'smile' | 'shut' | 'wide' | 'sharp' | 'aside' | 'up' | 'low'
  /** The brow's inner end: up is worry, down is anger. */
  readonly brow: number; readonly lift: number
  readonly mouth: 'calm' | 'smile' | 'grin' | 'laugh' | 'o' | 'frown' | 'firm' | 'shout' | 'pout' | 'wobble' | 'tiny'
  readonly blush: number; readonly tilt: number; /** Degrees each ear leans outward and back. */ readonly ears: number; readonly tail: number; readonly hands: Hands; readonly mark: Mark; readonly tear?: boolean
}
export const FEELINGS: Readonly<Record<Mood, Feeling>> = {
  neutral: { eyes: 'open', brow: 0, lift: 0, mouth: 'calm', blush: 0.15, tilt: 0, ears: 10, tail: 0, hands: 'rest', mark: 'none' },
  happy: { eyes: 'smile', brow: 0, lift: 3, mouth: 'smile', blush: 0.45, tilt: 4, ears: 8, tail: 1, hands: 'hip', mark: 'note' },
  laughing: { eyes: 'smile', brow: 2, lift: 5, mouth: 'laugh', blush: 0.5, tilt: -7, ears: 18, tail: 1.2, hands: 'laugh', mark: 'sparkle' },
  surprised: { eyes: 'wide', brow: 2, lift: 9, mouth: 'o', blush: 0.1, tilt: 0, ears: 0, tail: 1.6, hands: 'heart', mark: 'burst' },
  thinking: { eyes: 'up', brow: -2, lift: 3, mouth: 'tiny', blush: 0.1, tilt: 6, ears: 24, tail: 0.2, hands: 'think', mark: 'dots' },
  sad: { eyes: 'low', brow: 7, lift: 2, mouth: 'frown', blush: 0.1, tilt: 7, ears: 66, tail: -1, hands: 'clasp', mark: 'drop' },
  angry: { eyes: 'sharp', brow: -9, lift: -3, mouth: 'shout', blush: 0.2, tilt: -3, ears: 58, tail: 1.4, hands: 'hip', mark: 'anger' },
  worried: { eyes: 'open', brow: 7, lift: 4, mouth: 'wobble', blush: 0.1, tilt: 4, ears: 44, tail: -0.4, hands: 'clasp', mark: 'sweat' },
  determined: { eyes: 'sharp', brow: -6, lift: -1, mouth: 'firm', blush: 0.15, tilt: -2, ears: 4, tail: 0.8, hands: 'cheer', mark: 'flame' },
  pouting: { eyes: 'aside', brow: -4, lift: 0, mouth: 'pout', blush: 0.6, tilt: -6, ears: 50, tail: 0.6, hands: 'cross', mark: 'puff' },
  shy: { eyes: 'aside', brow: 4, lift: 2, mouth: 'tiny', blush: 0.75, tilt: 8, ears: 38, tail: 0.1, hands: 'clasp', mark: 'curl' },
  tender: { eyes: 'soft', brow: 2, lift: 1, mouth: 'smile', blush: 0.4, tilt: 6, ears: 22, tail: 0.3, hands: 'heart', mark: 'glow' },
  flustered: { eyes: 'wide', brow: 6, lift: 6, mouth: 'wobble', blush: 1, tilt: -4, ears: 30, tail: 1.5, hands: 'cross', mark: 'steam' },
  loving: { eyes: 'soft', brow: 3, lift: 2, mouth: 'smile', blush: 0.85, tilt: 8, ears: 16, tail: 0.7, hands: 'heart', mark: 'heart' },
  'tearful-joy': { eyes: 'smile', brow: 6, lift: 3, mouth: 'grin', blush: 0.6, tilt: 5, ears: 30, tail: 0.9, hands: 'heart', mark: 'joy', tear: true },
  sleepy: { eyes: 'shut', brow: 3, lift: 2, mouth: 'tiny', blush: 0.25, tilt: 10, ears: 54, tail: -0.6, hands: 'rest', mark: 'zzz' },
  relieved: { eyes: 'shut', brow: 1, lift: 2, mouth: 'smile', blush: 0.2, tilt: 3, ears: 18, tail: 0.2, hands: 'rest', mark: 'none' },
}

/** The face on a head whose chin is at (262, 254), in ink over skin. */
export function face(f: Feeling, ink: string, iris: string, blush: string, light: string): string {
  let out = ''
  for (const side of [-1, 1]) {
    const x = 262 + side * 21.5, y = 193, look = f.eyes === 'aside' ? 3.4 : 0, up = f.eyes === 'up' ? -2.6 : 0
    const lash = (d: string, w = 3.4): string => line(d, ink, w)
    const eye = (tall: number, lid: number): string => oval(x + look, y + 1.5 + up, 6.2, tall, iris) + oval(x + look, y + 2.4 + up, 3.1, tall * 0.56, ink) + disc(x + look - 2.1, y - tall * 0.42 + up, 1.7, light) + lash(`M${n(x - 11)} ${n(y - lid + 3)}Q${n(x)} ${n(y - lid - 6)} ${n(x + 11)} ${n(y - lid + 3)}`)
    if (f.eyes === 'open' || f.eyes === 'aside' || f.eyes === 'up') out += eye(8.4, 6)
    else if (f.eyes === 'wide') out += eye(9.8, 9.4)
    else if (f.eyes === 'soft') out += eye(5.6, 2.6)
    else if (f.eyes === 'low') out += oval(x, y + 4.4, 6, 4.6, iris) + lash(`M${n(x - 11)} ${n(y + (side < 0 ? 5 : 0))}Q${n(x)} ${n(y - 5)} ${n(x + 11)} ${n(y + (side < 0 ? 0 : 5))}`)
    else if (f.eyes === 'sharp') out += eye(6.8, 3.6) + lash(`M${n(x + side * 11.5)} ${n(y - 4.6)}L${n(x - side * 10)} ${n(y - 0.4)}`, 4)
    else if (f.eyes === 'smile') out += lash(`M${n(x - 10)} ${n(y + 3.4)}Q${n(x)} ${n(y - 9)} ${n(x + 10)} ${n(y + 3.4)}`, 3.8)
    else out += lash(`M${n(x - 10)} ${n(y)}Q${n(x)} ${n(y + 7.6)} ${n(x + 10)} ${n(y)}`, 3.6)
    // The brow, its inner end raised or drawn down.
    out += line(`M${n(x - side * 9)} ${n(y - 17 - f.lift - f.brow)}Q${n(x + side * 1)} ${n(y - 21 - f.lift)} ${n(x + side * 11)} ${n(y - 16 - f.lift + f.brow * 0.25)}`, ink, 2.6, { opacity: 0.8 })
    out += oval(262 + side * 30, 212, 10, 5.4, blush, { opacity: Math.min(0.85, f.blush) })
    if (f.blush > 0.7) out += line([-4, 0, 4].map((d) => `M${n(262 + side * 30 + d + 1.6)} 208.6l-3 6.4`).join(''), blush, 1.5)
    if (f.tear) out += path(`M${n(x + side * 9)} 201q5 8 0 11q-5 -3 0 -11Z`, light)
  }
  const m = { calm: line('M254 229q8 3.4 16 0', ink, 2.6), smile: line('M250 226q12 9.6 24 0', ink, 2.9), grin: path('M248 225q14 4 28 0q-3 13-14 13t-14-13Z', ink) + path('M251 226.6q11 3 22 0l-1.6 4q-9 2.4-18.8 0Z', light),
    laugh: path('M246 223q16 4 32 0q-1 19-16 19t-16-19Z', ink) + path('M253 238q9-7 18 0q-4 4-9 4t-9-4Z', blush), o: oval(262, 231, 5.2, 7, ink), frown: line('M252 232q10-7.4 20 0', ink, 2.8), firm: line('M251 229.6l22-1.4', ink, 3),
    shout: path('M249 225q13-4 26 0l-2.6 11q-10.4 3-20.8 0Z', ink) + path('M252.6 226.4q9.4-2.4 18.8 0l-.8 3q-8.4-1.6-17.2 0Z', light), pout: line('M255 231q7-6 14 0', ink, 3), wobble: line('M250 230q4-5 8 0t8 0t8 0', ink, 2.7), tiny: line('M257 229.6q5 2.6 10 0', ink, 2.7) }
  return out + m[f.mouth] + line('M262 210l-2 4.6', ink, 1.6, { opacity: 0.45 })
}

/** The mark beside her head, drawn around (0, 0) about 60 units across. */
export function mark(kind: Mark, colour: string, ink: string): string {
  const s = (d: string, w = 6): string => line(d, ink, w + 5) + line(d, colour, w), f = (d: string): string => path(d, colour, { stroke: ink, 'stroke-width': 5, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })
  const heart = (x: number, y: number, k: number): string => f(`M${n(x)} ${n(y + 14 * k)}C${n(x - 22 * k)} ${n(y - 2 * k)} ${n(x - 12 * k)} ${n(y - 18 * k)} ${n(x)} ${n(y - 7 * k)}C${n(x + 12 * k)} ${n(y - 18 * k)} ${n(x + 22 * k)} ${n(y - 2 * k)} ${n(x)} ${n(y + 14 * k)}Z`)
  const drop = (x: number, y: number, k: number): string => f(`M${n(x)} ${n(y - 18 * k)}C${n(x + 16 * k)} ${n(y + 2 * k)} ${n(x + 11 * k)} ${n(y + 15 * k)} ${n(x)} ${n(y + 15 * k)}C${n(x - 11 * k)} ${n(y + 15 * k)} ${n(x - 16 * k)} ${n(y + 2 * k)} ${n(x)} ${n(y - 18 * k)}Z`)
  switch (kind) {
    case 'none': return ''
    case 'note': return s('M-10 16V-18L16-24V8') + f('M-10 16a9 7 0 1 1-1-6Z') + f('M16 8a9 7 0 1 1-1-6Z')
    case 'sparkle': return f(burst(-4, 4, 4, 24, 6)) + f(burst(20, -18, 4, 12, 3.4))
    case 'burst': return s('M0-24V6', 9) + s('M0 22v.1', 10)
    case 'dots': return [-20, 0, 20].map((x) => f(`M${x - 6} 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z`)).join('')
    case 'drop': return drop(0, 0, 1.2)
    case 'anger': return s('M-22-8Q-6-6-8-22M8-22Q6-6 22-8M22 8Q6 6 8 22M-8 22Q-6 6-22 8', 6)
    case 'sweat': return drop(-10, 4, 0.9) + drop(14, -10, 0.6)
    case 'flame': return f('M0 24C-22 20-20-2-6-10C-6-2 0 0 2-4C6-12 2-20-2-26C18-20 26 0 16 14C12 21 6 24 0 24Z')
    case 'puff': return f('M-20 8a12 12 0 0 1 4-23a14 14 0 0 1 26-3a12 12 0 0 1 10 22a12 12 0 0 1-12 10h-18a11 11 0 0 1-10-6Z')
    case 'curl': return s('M-20 14C-26-14 18-24 18 0C18 16-6 16-4 2C-3-5 7-5 7 1', 5)
    case 'glow': return [0, 45, 90, 135, 180, 225, 270, 315].map((a) => group(s('M0-15v-9', 4), { transform: `rotate(${a})` })).join('') + f('M-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z')
    case 'steam': return s('M-16 18q-9-9 0-18t0-18M2 18q-9-9 0-18t0-18M20 18q-9-9 0-18t0-18', 5)
    case 'heart': return heart(-4, 4, 1.2) + heart(22, -18, 0.6)
    case 'joy': return heart(4, 2, 1) + drop(-22, 8, 0.6)
    case 'zzz': return s('M-22 0h14l-14 18h14', 5) + s('M0-14h12l-12 14h12', 4.4) + s('M20-26h9l-9 10h9', 3.6)
  }
}

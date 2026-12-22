// Colours. A stand-in figure is one colour family: her theme colour, taken from ink to light in the game's own light.
import type { Game } from '../ids.js'
import { MAT } from './body.js'
import { TONE_COUNT } from './raster.js'

export type Rgb = readonly [number, number, number]
export type Hsl = readonly [number, number, number]

export function hexToRgb(hex: string): Rgb { const n = parseInt(hex.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
export const rgbToHex = (c: Rgb): string => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export function rgbToHsl([r, g, b]: Rgb): Hsl {
  const R = r / 255, G = g / 255, B = b / 255, max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2, d = max - min
  if (!d) return [0, 0, l]
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]
}
export function hslToRgb([h, s, l]: Hsl): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s, H = ((h % 360) + 360) % 360 / 60, x = c * (1 - Math.abs(H % 2 - 1)), m = l - c / 2
  const [r, g, b] = H < 1 ? [c, x, 0] : H < 2 ? [x, c, 0] : H < 3 ? [0, c, x] : H < 4 ? [0, x, c] : H < 5 ? [x, 0, c] : [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}
export const hsl = (h: number, s: number, l: number): string => rgbToHex(hslToRgb([h, Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, l))]))
export const mix = (a: string, b: string, t: number): string => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]) }

/** The light each game is seen in: where shadows go, what the rim is, how loud a colour may be. */
export const LIGHT: Readonly<Record<Game, { shadow: string; warm: string; rim: string; ink: string }>> = {
  farm: { shadow: '#3a2b52', warm: '#ffe2ad', rim: '#ffc46b', ink: '#241a33' },
  quest: { shadow: '#2c2440', warm: '#fff0cf', rim: '#f4d58a', ink: '#1d1626' },
  cyberpunk: { shadow: '#0e1a33', warm: '#d6f4ff', rim: '#35e8ff', ink: '#070b16' },
}

/** Ink, deep, shade, base, light, rim, from one colour in a game's light. */
export function ramp(base: string, game: Game, rim = LIGHT[game].rim): string[] {
  const l = LIGHT[game]
  return [mix(mix(base, l.ink, 0.8), '#000000', 0.12), mix(base, l.shadow, 0.62), mix(base, l.shadow, 0.32), base, mix(base, l.warm, 0.42), mix(base, rim, 0.72)]
}

export interface Colours { readonly theme: string; readonly accent?: string; readonly skin?: string; readonly hair?: string; readonly glow?: string; readonly rim?: string; readonly cloth?: string }

/** The palette for a figure: index 0 is clear, then six tones for each material. */
export function palette(c: Colours, game: Game): string[] {
  const [h, s, l] = rgbToHsl(hexToRgb(c.theme)), sat = Math.max(0.1, Math.min(h > 75 && h < 165 ? 0.52 : 0.72, s)), mid = Math.max(0.34, Math.min(0.62, l))
  const cyber = game === 'cyberpunk', accent = c.accent ?? (game === 'farm' ? '#e8b04a' : game === 'quest' ? '#d9ae4e' : hsl(h, 0.9, 0.62))
  const rows: Record<number, string> = {
    [MAT.skin]: c.skin ?? mix(hsl(h, sat * 0.5, cyber ? 0.74 : 0.82), cyber ? '#cfe0ee' : '#f6d8c0', cyber ? 0.55 : 0.82),
    [MAT.hair]: c.hair ?? hsl(h, sat * 0.92, mid * (cyber ? 0.72 : 0.68)),
    [MAT.cloth]: c.cloth ? c.cloth : cyber ? mix(hsl(h, sat, mid), '#28344a', 0.4) : hsl(h, sat, mid),
    [MAT.cloth2]: cyber ? mix(hsl(h, sat * 0.5, 0.26), '#1b2436', 0.55) : hsl(h + (game === 'quest' ? -18 : 14), sat * 0.62, mid * 0.62),
    [MAT.trim]: accent,
    [MAT.boot]: cyber ? '#2a3448' : mix(hsl(h, sat * 0.5, 0.28), '#4a3222', 0.5),
    [MAT.metal]: cyber ? mix('#5d6e88', hsl(h, sat, mid), 0.16) : game === 'quest' ? '#a9b0c0' : '#c3b7a2',
    [MAT.glow]: c.glow ?? (cyber ? hsl(h, 1, 0.68) : mix(accent, '#fff6d8', 0.6)),
    [MAT.ink]: LIGHT[game].ink,
    [MAT.blade]: cyber ? '#aebfd6' : '#d3d9e4',
    // What's broken sparks in no colour of hers, so it shows on a phone.
    [MAT.spark]: '#ff8a4d',
    [MAT.wing]: mix(accent, hsl(h, sat, 0.34), cyber ? 0.55 : 0.5),
  }
  const out = ['']
  for (let m = 1; m <= MAT.spark; m++) {
    const r = ramp(rows[m]!, game, c.rim)
    if (m === MAT.ink) out.push(...Array.from({ length: TONE_COUNT }, () => rows[m]!))
    else if (m === MAT.glow || m === MAT.spark) out.push(r[0]!, rows[m]!, rows[m]!, rows[m]!, rows[m]!, rows[m]!)
    else if (m === MAT.skin) out.push(r[0]!, mix(rows[m]!, rows[MAT.hair]!, 0.5), mix(rows[m]!, rows[MAT.hair]!, 0.2), r[3]!, r[4]!, r[5]!)
    else out.push(...r)
  }
  return out
}

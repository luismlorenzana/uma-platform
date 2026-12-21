// Who a stand-in person is: her colour, her hair, her ears. It comes from her id alone, or from her own theme colour when
// the game has it, so the same Heroine looks the same in every picture of every kind, and two never look alike.
import { chooser } from './ids.js'
import { hexToRgb, hsl, mix, rgbToHsl } from './sprites/palette.js'
import type { HairStyle } from './sprites/body.js'

export const HAIR_STYLES: readonly HairStyle[] = ['long', 'bob', 'ponytail', 'twin', 'braid', 'short', 'wavy', 'bun']
export const EMBLEMS = ['star', 'moon', 'leaf', 'flower', 'ribbon', 'drop', 'flame', 'diamond', 'clover', 'feather', 'wave', 'horseshoe'] as const
export type Emblem = (typeof EMBLEMS)[number]
export interface Theme { /** Her main colour, `#rrggbb` or `RRGGBB`. */ readonly main: string; /** Her second colour. */ readonly sub?: string }
export interface Person { readonly id: string; readonly theme: string; readonly accent: string; readonly hairColour: string; readonly hair: HairStyle; readonly emblem: Emblem; /** Which ear carries the ornament. */ readonly side: 1 | -1; readonly fringe: number; readonly seed: number }

const clean = (hex: string): string => { const h = hex.replace('#', '').toLowerCase(); return /^[0-9a-f]{6}$/.test(h) ? '#' + h : '#b0708a' }

export function personOf(id: string, theme?: Theme): Person {
  const c = chooser('person/' + id), wheel = c.next(), sat = 0.4 + c.next() * 0.28, light = 0.42 + c.next() * 0.16
  // Greens take up a third of the hue circle and look alike: squeeze them, so a crowd spreads over colours an eye tells apart.
  const hue = (wheel < 0.16 ? wheel / 0.16 * 45 : wheel < 0.34 ? 45 + (wheel - 0.16) / 0.18 * 115 : 160 + (wheel - 0.34) / 0.66 * 200)
  const main = theme ? clean(theme.main) : hsl(hue, sat, light), [h, s, l] = rgbToHsl(hexToRgb(main))
  const accent = theme?.sub ? clean(theme.sub) : c.pick([hsl(h + 180, 0.5, 0.66), hsl(h + 38, 0.62, 0.62), hsl(h - 38, 0.6, 0.64), '#e8bd5c', '#f0ead8', hsl(h + 120, 0.42, 0.64)])
  const S = Math.max(0.16, s), hairColour = c.pick([hsl(h, S * 0.9, Math.max(0.22, l * 0.62)), hsl(h + 16, S * 0.7, 0.3), mix(hsl(h, S, 0.32), '#5b3a26', 0.55), mix(hsl(h, S, 0.62), '#e9d3a4', 0.45), mix(hsl(h, S, 0.7), '#dcdde6', 0.5), hsl(h - 16, S * 0.6, 0.22)])
  return { id, theme: main, accent, hairColour, hair: c.pick(HAIR_STYLES), emblem: c.pick(EMBLEMS), side: c.next() < 0.5 ? 1 : -1, fringe: Math.floor(c.next() * 4), seed: Math.floor(c.next() * 1e9) }
}

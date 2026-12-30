// Uma Design's chart colours, and the arithmetic that checks them (palette.test.ts), so a palette is computed safe rather
// than judged by eye: OKLab distance between neighbours for normal vision and the three colour-vision deficiencies
// (Machado, Oliveira and Fernandes 2009, full severity), and WCAG contrast against the chart's surface.

/** The chart surfaces: uma-kit's panel, light and dark (packages/kit/theme.css). */
export const SURFACE = { light: '#ffffff', dark: '#17202b' } as const

/**
 * The sequential ramp, one hue from least to most: four steps. A cell's docs depth (thin, precise, deep) takes steps 1 to 3;
 * its share of packets done takes 0 to 3 (none, some, most, all). Dark mode has its own steps from the same hue, rising in
 * lightness against the dark surface.
 */
export const RAMP = {
  light: ['#6390ca', '#376daf', '#134b8b', '#002c5e'],
  dark: ['#4773ab', '#6295d4', '#89b7f3', '#b9daff'],
} as const

/** Each game's own colour, in the games' fixed order (farm, quest, cyberpunk): identity only, never a rank. */
export const GAME_COLOURS = {
  light: { farm: '#00866e', quest: '#d26c28', cyberpunk: '#8745b0' },
  dark: { farm: '#51c1a7', quest: '#fa9d68', cyberpunk: '#c188ea' },
} as const

/**
 * Series inside one game's chart (her five Ways, the siege's five posts), in a fixed order and never cycled: five slots, every
 * pair apart for every vision, not only neighbours, since a line chart sets any two side by side. A chart with more series than
 * this is drawn as small multiples instead.
 */
export const SERIES = {
  light: ['#547dd1', '#a9578d', '#928b45', '#3f4797', '#793443'],
  dark: ['#58ecdf', '#f46a90', '#88ae24', '#ba77ee', '#f4b98c'],
} as const

type Rgb = readonly [number, number, number]

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) throw new Error(`Not a colour: ${hex}`)
  const n = Number.parseInt(m[1]!, 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const linear = (hex: string): Rgb => hexToRgb(hex).map(toLinear) as unknown as Rgb

function oklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

export type Vision = 'normal' | 'protan' | 'deutan' | 'tritan'
const MACHADO: Record<Exclude<Vision, 'normal'>, readonly Rgb[]> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
}
const clamp = (v: number) => Math.min(1, Math.max(0, v))
function seen(hex: string, vision: Vision): Rgb {
  const c = linear(hex)
  if (vision === 'normal') return c
  return MACHADO[vision].map((row) => clamp(row[0] * c[0] + row[1] * c[1] + row[2] * c[2])) as unknown as Rgb
}

/** OKLab distance ×100 between two colours, as a reader with that vision sees them. */
export function deltaE(a: string, b: string, vision: Vision = 'normal'): number {
  const [l1, a1, b1] = oklab(seen(a, vision)), [l2, a2, b2] = oklab(seen(b, vision))
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100
}

/** OKLab lightness, 0 to 1. */
export const lightness = (hex: string): number => oklab(linear(hex))[0]

/** WCAG contrast ratio between two colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => { const [r, g, bl] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * bl }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** The smallest neighbour-to-neighbour distance in a list of colours, over every vision. */
export function closestPair(colours: readonly string[], visions: readonly Vision[] = ['normal', 'protan', 'deutan', 'tritan']): { vision: Vision; distance: number } {
  let best = { vision: 'normal' as Vision, distance: Infinity }
  for (const vision of visions) for (let i = 1; i < colours.length; i++) {
    const distance = deltaE(colours[i - 1]!, colours[i]!, vision)
    if (distance < best.distance) best = { vision, distance }
  }
  return best
}

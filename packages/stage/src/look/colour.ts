// Colours as `#rrggbb`, worked out by hand so a palette costs nothing to make: mixed, made lighter or darker, and seen through
// another colour. Pure.

const channels = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
const hex = (rgb: readonly number[]): string => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

/** Partway from one colour to another. At 0 and 1 it's exactly the one or the other. */
export function mixColour(a: string, b: string, t: number): string {
  const x = channels(a), y = channels(b)
  return hex(x.map((v, i) => v + (y[i]! - v) * t))
}
/** Lighter above 1 and darker below, keeping its hue. */
export function scaleColour(c: string, by: number): string { return hex(channels(c).map((v) => v * by)) }
/** How bright it looks, from 0 to 1. */
export function brightness(c: string): number { const [r, g, b] = channels(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 }
/** A colour seen through a filter of another, by how much: its hue moves toward the filter's, and something dark stays dark. `grey`
 * above 0 takes some colour out of it, and below 0 puts more in. */
export function filterColour(c: string, through: string, by: number, grey = 0): string {
  const light = Math.max(0.05, brightness(through)), f = channels(through).map((v) => v / 255 / light)
  const seen = channels(c).map((v, i) => v * f[i]!), mid = (0.2126 * seen[0]! + 0.7152 * seen[1]! + 0.0722 * seen[2]!)
  return mixColour(c, hex(seen.map((v) => v + (mid - v) * grey)), by)
}

/** Five shades of one colour, darkest first: a grass's or a leaf's. `spread` is how far the ends are from the middle. */
export const ramp5 = (mid: string, spread = 0.36): readonly string[] => [1 - spread, 1 - spread / 2, 1, 1 + spread / 2, 1 + spread].map((k) => scaleColour(mid, k))
/** Four of one colour as a floor or a roof has them: the colour, a lighter one, a darker one, and the darkest for the joins. */
export const ramp4 = (mid: string, spread = 1): readonly string[] => [1, 1 + 0.09 * spread, 1 - 0.09 * spread, 1 - 0.32 * spread].map((k) => scaleColour(mid, k))
/** Three of a wall: the colour, a lighter one and a darker one. */
export const ramp3 = (mid: string): readonly string[] => [1, 1.04, 0.955].map((k) => scaleColour(mid, k))

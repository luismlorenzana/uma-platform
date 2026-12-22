// The pieces every illustration is made of: numbers kept short, soft limbs, gradients without blur filters (they are slow
// on a phone), and the document itself.
export type P = readonly [number, number]
export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const tag = (name: string, attrs: Record<string, string | number | undefined>, inside = ''): string => {
  let out = '<' + name
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== '') out += ` ${k}="${typeof v === 'number' ? n(v) : v}"`
  return inside ? `${out}>${inside}</${name}>` : out + '/>'
}
export const path = (d: string, fill: string, more: Record<string, string | number | undefined> = {}): string => tag('path', { d, fill, ...more })
export const line = (d: string, stroke: string, width: number, more: Record<string, string | number | undefined> = {}): string => tag('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more })
export const rect = (x: number, y: number, width: number, height: number, fill: string, more: Record<string, string | number | undefined> = {}): string => tag('rect', { x, y, width, height, fill, ...more })
export const disc = (cx: number, cy: number, r: number, fill: string, more: Record<string, string | number | undefined> = {}): string => tag('circle', { cx, cy, r, fill, ...more })
export const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, more: Record<string, string | number | undefined> = {}): string => tag('ellipse', { cx, cy, rx, ry, fill, ...more })
export const group = (inside: string, attrs: Record<string, string | number | undefined> = {}): string => inside ? tag('g', attrs, inside) : ''
export const poly = (points: readonly P[], fill: string, more: Record<string, string | number | undefined> = {}): string => path('M' + points.map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + 'Z', fill, more)

/** Collects gradients and clips, each once. */
export class Defs {
  private readonly made = new Map<string, string>()
  private add(kind: string, body: (id: string) => string, key: string): string {
    const k = kind + key, id = this.made.get(k) ? [...this.made.keys()].indexOf(k) : this.made.size
    if (!this.made.has(k)) this.made.set(k, body('d' + id))
    return 'd' + id
  }
  /** A straight gradient, top to bottom unless told; stops are `[offset, colour, opacity]`. */
  linear(stops: readonly (readonly [number, string, number?])[], to: readonly [number, number, number, number] = [0, 0, 0, 1]): string {
    const s = stops.map(([o, c, a]) => tag('stop', { offset: String(o), 'stop-color': c, 'stop-opacity': a === undefined ? undefined : String(a) })).join('')
    return `url(#${this.add('l', (id) => tag('linearGradient', { id, x1: String(to[0]), y1: String(to[1]), x2: String(to[2]), y2: String(to[3]) }, s), s + to.join())})`
  }
  /** A glow: full in the middle, gone at the edge. */
  glow(colour: string, strength = 1, middle = 0): string {
    const s = tag('stop', { offset: String(middle), 'stop-color': colour, 'stop-opacity': String(strength) }) + tag('stop', { offset: '.45', 'stop-color': colour, 'stop-opacity': String(Math.round(strength * 36) / 100) }) + tag('stop', { offset: '1', 'stop-color': colour, 'stop-opacity': '0' })
    return `url(#${this.add('r', (id) => tag('radialGradient', { id }, s), s)})`
  }
  clip(inside: string): string { return `url(#${this.add('c', (id) => tag('clipPath', { id }, inside), inside)})` }
  pattern(size: readonly [number, number], inside: string, turn = 0): string {
    return `url(#${this.add('p', (id) => tag('pattern', { id, width: size[0], height: size[1], patternUnits: 'userSpaceOnUse', patternTransform: turn ? `rotate(${turn})` : undefined }, inside), size.join() + turn + inside)})`
  }
  toString(): string { return this.made.size ? `<defs>${[...this.made.values()].join('')}</defs>` : '' }
}

/** A soft tapering limb through three joints, as a closed outline: the bend is a curve, so an elbow is never a corner. */
export function limb(a: P, b: P, c: P, wa: number, wb: number, wc: number): string {
  const mixed = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], u = mixed(b, a, 0.3), v = mixed(b, c, 0.3)
  const mids: { p: P; w: number }[] = [{ p: a, w: wa }, { p: mixed(a, b, 0.36), w: wa * 0.97 }, { p: u, w: wb * 1.08 }]
  for (const t of [0.25, 0.5, 0.75]) { const x = mixed(mixed(u, b, t), mixed(b, v, t), t); mids.push({ p: x, w: wb * 1.04 }) }
  mids.push({ p: v, w: wb * 1.03 }, { p: mixed(b, c, 0.62), w: (wb + wc) / 2 + 1 }, { p: c, w: wc })
  const left: string[] = [], right: string[] = []
  mids.forEach(({ p, w }, i) => {
    const q = mids[Math.max(0, i - 1)]!.p, r = mids[Math.min(mids.length - 1, i + 1)]!.p, x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y) || 1
    left.push(`${n(p[0] - y / l * w / 2)} ${n(p[1] + x / l * w / 2)}`); right.unshift(`${n(p[0] + y / l * w / 2)} ${n(p[1] - x / l * w / 2)}`)
  })
  return `M${left.join('L')}A${n(wc / 2)} ${n(wc / 2)} 0 0 0 ${right.join('L')}A${n(wa / 2)} ${n(wa / 2)} 0 0 0 ${left[0]}Z`
}
/** A star, a flower or a cog: points out and in around a middle. */
export function burst(cx: number, cy: number, points: number, outer: number, inner: number, turn = 0): string {
  let d = ''
  for (let i = 0; i < points * 2; i++) { const a = (i / points / 2) * Math.PI * 2 + turn - Math.PI / 2, r = i % 2 ? inner : outer; d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}` }
  return d + 'Z'
}

export function svg(width: number, height: number, defs: Defs, body: string, view?: readonly [number, number, number, number]): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${(view ?? [0, 0, width, height]).map(n).join(' ')}">${defs}${body}</svg>`
}
/** An SVG as an image address. Only what a data address must escape is escaped, so it stays short. */
export const address = (text: string): string => 'data:image/svg+xml,' + text.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/&/g, '%26')

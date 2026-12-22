// A small software renderer: triangles into a depth buffer, lit in steps, then reduced to one texel grid of
// (material, tone) pairs. That is what makes a posed 3D figure read as drawn pixel art, and it is the same in Node and in
// a browser: no canvas, no WebGL, no randomness.
import type { V } from './vec.js'

/** Tones, dark to light. `INK` is the outline, `RIM` the light behind her, `GLOW` never shaded. */
export const TONES = { ink: 0, deep: 1, shade: 2, base: 3, light: 4, rim: 5 } as const
export const TONE_COUNT = 6

/** One texel: 0 is empty, otherwise 1 + material × TONE_COUNT + tone. */
export interface TexelGrid { readonly w: number; readonly h: number; readonly px: Uint8Array }

/** Fine samples a texel, each way. */
const FINE = 2

export interface View {
  /** Texels a unit. */
  readonly scale: number
  /** The figure's facing, in degrees about y; 0 looks at the viewer. */
  readonly yaw: number
  /** How far the camera looks down, in degrees. */
  readonly pitch: number
  readonly w: number
  readonly h: number
  /** Where the origin (the ground between her feet) lands, in texels. */
  readonly ox: number
  readonly oy: number
  /** Where the light comes from, in view space. */
  readonly light: V
  /** The light behind her, or none. */
  readonly rim?: V
}

const unit = (v: V): V => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }

/** The working buffers, kept between frames: a set draws a hundred, one after another, and never two at once. */
let work = { size: 0, depth: new Float32Array(0), mat: new Uint8Array(0), part: new Uint8Array(0), lit: new Float32Array(0), rimmed: new Float32Array(0) }
function buffers(size: number): typeof work {
  if (work.size < size) work = { size, depth: new Float32Array(size), mat: new Uint8Array(size), part: new Uint8Array(size), lit: new Float32Array(size), rimmed: new Float32Array(size) }
  work.depth.fill(-1e9, 0, size); work.mat.fill(0, 0, size)
  return work
}

/** One frame being drawn. Read its `texels` before making the next one. */
export class Raster {
  private readonly W: number
  private readonly H: number
  private readonly depth: Float32Array
  private readonly mat: Uint8Array
  private readonly part: Uint8Array
  private readonly lit: Float32Array
  private readonly rimmed: Float32Array
  private readonly cy: number; private readonly sy: number; private readonly cp: number; private readonly sp: number
  private readonly light: V
  private readonly rim: V | null
  /** The fine samples touched so far: nothing outside them needs a look. */
  private left = Infinity; private right = -1; private top = Infinity; private bottom = -1

  constructor(readonly view: View) {
    this.W = view.w * FINE; this.H = view.h * FINE
    const b = buffers(this.W * this.H)
    this.depth = b.depth; this.mat = b.mat; this.part = b.part; this.lit = b.lit; this.rimmed = b.rimmed
    const y = view.yaw * Math.PI / 180, p = view.pitch * Math.PI / 180
    this.cy = Math.cos(y); this.sy = Math.sin(y); this.cp = Math.cos(p); this.sp = Math.sin(p)
    this.light = unit(view.light); this.rim = view.rim ? unit(view.rim) : null
  }

  /** A direction in view space: x right, y up, z toward the viewer. */
  direction(v: V): V {
    const x = v[0] * this.cy + v[2] * this.sy, z = -v[0] * this.sy + v[2] * this.cy
    return [x, v[1] * this.cp - z * this.sp, v[1] * this.sp + z * this.cp]
  }
  /** A point in texels (y down), with its depth. */
  project(v: V): V {
    const d = this.direction(v)
    return [this.view.ox + d[0] * this.view.scale, this.view.oy - d[1] * this.view.scale, d[2]]
  }

  /** One triangle of points and normals. `material` from 1; `part` tells limbs apart for the lines between them. */
  tri(a: V, b: V, c: V, na: V, nb: V, nc: V, material: number, part: number): void {
    const A = this.project(a), B = this.project(b), C = this.project(c)
    const ax = A[0] * FINE, ay = A[1] * FINE, bx = B[0] * FINE, by = B[1] * FINE, cx = C[0] * FINE, cy = C[1] * FINE
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-6) return
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(this.W - 1, Math.ceil(Math.max(ax, bx, cx)))
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(this.H - 1, Math.ceil(Math.max(ay, by, cy)))
    if (x0 > x1 || y0 > y1) return
    if (x0 < this.left) this.left = x0
    if (x1 > this.right) this.right = x1
    if (y0 < this.top) this.top = y0
    if (y1 > this.bottom) this.bottom = y1
    const NA = this.direction(na), NB = this.direction(nb), NC = this.direction(nc)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5
      const u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area
      const v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area
      const w = 1 - u - v
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue
      const z = u * A[2] + v * B[2] + w * C[2], i = y * this.W + x
      if (z <= this.depth[i]!) continue
      let nx = u * NA[0] + v * NB[0] + w * NC[0], ny = u * NA[1] + v * NB[1] + w * NC[1], nz = u * NA[2] + v * NB[2] + w * NC[2]
      const l = Math.hypot(nx, ny, nz) || 1
      // Cloth and hair are seen from both sides.
      const flip = nz < 0 ? -1 : 1
      nx = nx / l * flip; ny = ny / l * flip; nz = nz / l * flip
      this.depth[i] = z; this.mat[i] = material; this.part[i] = part
      this.lit[i] = nx * this.light[0] + ny * this.light[1] + nz * this.light[2]
      this.rimmed[i] = this.rim ? (1 - nz) * Math.max(0, nx * this.rim[0] + ny * this.rim[1] + nz * this.rim[2] + 0.35) : 0
    }
  }

  /** The texel grid: tones by light, a line where one part passes in front of another, and a dark outline outside. */
  texels(options: { glow?: ReadonlySet<number>; outline?: boolean } = {}): TexelGrid {
    const { w, h } = this.view, px = new Uint8Array(w * h), near = new Float32Array(w * h).fill(-1e9), parts = new Uint8Array(w * h)
    const votes = new Map<number, number>()
    // One texel of room on every side, for the outline.
    const x0 = Math.max(0, Math.floor(this.left / FINE) - 1), x1 = Math.min(w - 1, Math.floor(this.right / FINE) + 1), y0 = Math.max(0, Math.floor(this.top / FINE) - 1), y1 = Math.min(h - 1, Math.floor(this.bottom / FINE) + 1)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      votes.clear()
      let filled = 0, best = 0, bestVotes = 0, z = -1e9, part = 0
      for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) {
        const k = (y * FINE + j) * this.W + x * FINE + i, m = this.mat[k]!
        if (!m) continue
        filled++
        const l = this.lit[k]!
        const tone = options.glow?.has(m) ? TONES.light : this.rimmed[k]! > 0.42 ? TONES.rim : l > 0.78 ? TONES.light : l > 0.32 ? TONES.base : l > -0.12 ? TONES.shade : TONES.deep
        const key = 1 + (m - 1) * TONE_COUNT + tone, n = (votes.get(key) ?? 0) + 1
        votes.set(key, n)
        if (n > bestVotes) { bestVotes = n; best = key; part = this.part[k]! }
        if (this.depth[k]! > z) z = this.depth[k]!
      }
      if (filled * 2 >= FINE * FINE) { px[y * w + x] = best; near[y * w + x] = z; parts[y * w + x] = part }
    }
    // A lone lit texel is noise, not light.
    const lone = (i: number, x: number, y: number): boolean => {
      let n = 0
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) if (v * w + u !== i && px[v * w + u] === px[i]) n++
      return n < 2
    }
    const out = px.slice()
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x, v = px[i]!
      if (v && (v - 1) % TONE_COUNT === TONES.rim && lone(i, x, y)) out[i] = v - 1
    }
    // Inner lines: the texel behind, where a nearer part ends over it.
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x
      if (!px[i] || options.glow?.has(Math.floor((px[i]! - 1) / TONE_COUNT) + 1)) continue
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const u = x + dx, v = y + dy
        if (u < 0 || v < 0 || u >= w || v >= h) continue
        const j = v * w + u
        if (px[j] && parts[j] !== parts[i] && near[j]! - near[i]! > 2.2) { out[i] = 1 + Math.floor((px[i]! - 1) / TONE_COUNT) * TONE_COUNT + TONES.deep; break }
      }
    }
    if (options.outline !== false) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x
      if (px[i]) continue
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) {
        const u = x + dx, v = y + dy
        if (u < 0 || v < 0 || u >= w || v >= h) continue
        const m = px[v * w + u]!
        if (m) { out[i] = 1 + Math.floor((m - 1) / TONE_COUNT) * TONE_COUNT + TONES.ink; break }
      }
    }
    return { w, h, px: out }
  }
}

// Packs a figure's posed frames into the stage's sprite set (docs/sprites/format.md): the same cell, foot, anchors, events
// and field names a real set has, so a game plays a stand-in and a real Heroine through one path.
import type { Game } from '../ids.js'
import { GLOWING, MAT, sculpt, type FigureSpec, type Points } from './body.js'
import { hexToRgb, palette, type Colours } from './palette.js'
import { ACTIONS, type PosedAction, type View } from './poses.js'
import { Raster, TONE_COUNT, type TexelGrid } from './raster.js'
import type { V } from './vec.js'

export interface SetPoint { x: number; y: number }
export interface SetBox extends SetPoint { w: number; h: number }
export interface SetRect { page: number; x: number; y: number; w: number; h: number; dx: number; dy: number }
export interface SetFrame extends SetRect {
  ms: number | null; headLocked: boolean; headOffset?: SetPoint; grip?: SetPoint & { angle: number }; off?: SetPoint; cast?: SetPoint; hold: string; air: boolean; hit: SetPoint
  bounds: { left: number; right: number; top: number; bottom: number; width: number; height: number }; handOcclusion?: SetBox; view?: string
}
export interface SetAction { loop: boolean; events: { impact?: number; release?: number; hold?: [number, number]; repeat?: [number, number] }; frames: SetFrame[] }
/** The same shape as uma-data's `SpriteSet`. */
export interface StandInSet {
  outfitId: number; revision: number; profile: string; cell: number; logicalCell: number; foot: SetPoint; headBox: SetBox; faceBox: SetBox; hit: SetPoint
  pages: { path: string; width: number; height: number }[]; faces: Record<string, SetRect & { place: SetBox }>; actions: Record<string, SetAction>
}
/** One page's pixels, straight RGBA. `new ImageData(page.data, page.width)` is a texture source as it is. */
export interface StandInPage { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }
export interface BuiltSet { set: StandInSet; pages: StandInPage[] }

/** Texture pixels a drawn texel: on a 3× phone one texel is one point. */
export const TEXEL = 3
/** Units to texture pixels: a standing figure, ears and shoes, is 208 of the 256 cell. */
const TALL = 208 / 114
const YAWS: Record<Exclude<View, 'battle'>, number> = { left: -76, right: 76, front: 0, back: 180 }

/** Anything the builder can draw: it sculpts one frame and says where its hands and head are. */
export interface Subject { sculpt(out: Raster, frame: Drawable): Points }
export interface Drawable {
  readonly action: string; readonly index: number; readonly count: number; readonly posed: PosedAction['frames'][number]
  /** The picture is flipped after it's drawn, so the arm drawn as `near` is her right one, not her left. */
  readonly flipped: boolean
}

export type Facing = 'left' | 'right' | 'front' | 'back'
export type Hand = 'left' | 'right'
export interface SetRequest {
  readonly id: number; readonly game: Game; readonly subject: Subject; readonly colours: Colours
  readonly actions: Readonly<Record<string, PosedAction>>; readonly names: readonly string[]
  /** Names another part of a game calls the same action by. */
  readonly alias?: Readonly<Record<string, string>>
  readonly cell?: number; readonly size?: number
  /** Which way the fight frames look: a party member faces image-left, a foe image-right. */
  readonly faces?: Facing
  /** Which of her own hands fights. Left out, it's the one nearer the viewer, whichever way she looks. */
  readonly hand?: Hand
  /** Seen from in front or from behind (a tactical board's far side). */
  readonly from?: 'front' | 'rear'
  readonly profile?: string
}

interface Drawn { grid: TexelGrid; left: number; top: number; w: number; h: number; dx: number; dy: number; points: Record<keyof Points, V>; mirror: boolean; key: string }

export function buildSet(q: SetRequest): BuiltSet {
  const cell = q.cell ?? 256, size = q.size ?? 1, foot = { x: cell / 2, y: Math.round(cell * 240 / 256) }, units = TALL * size / TEXEL
  const grid = Math.ceil(cell * 1.5 / TEXEL), ox = Math.floor(grid / 2), oy = Math.floor(grid * 0.84), rear = q.from === 'rear'
  const limit = Math.floor(cell / TEXEL) - 2
  const draw = (action: string, index: number): Drawn => {
    const posed = q.actions[action]!.frames[index]!, fight = posed.view === 'battle', faces = q.faces ?? 'left'
    // The figure is built left-handed. Flipping the picture makes her right-handed, and turns her round; the camera turns her back.
    const flipped = fight ? (q.hand ? q.hand === 'right' : faces === 'right') : posed.view === 'right', mirror = flipped
    // Straight on, a blade held forward is a line: a front or a back is turned a little, so what she holds clears her body.
    const aside = faces === 'front' ? 22 : faces === 'back' ? -158 : ((faces === 'left') === !flipped ? -1 : 1) * (rear ? 124 : 56)
    const yaw = posed.view === 'right' ? YAWS.left : fight ? aside : YAWS[posed.view]
    const out = new Raster({ scale: units, yaw, pitch: 9, w: grid, h: grid, ox, oy, light: [mirror ? 0.5 : -0.5, 0.75, 0.6], rim: [mirror ? -0.85 : 0.85, 0.3, -0.4] })
    const points = q.subject.sculpt(out, { action, index, count: q.actions[action]!.frames.length, posed, flipped }), g = out.texels({ glow: GLOWING })
    let l = grid, r = -1, t = grid, b = -1
    for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) if (g.px[y * grid + x]) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y }
    if (r < 0) { l = r = ox; t = b = oy }
    // Whatever reaches past the cell is trimmed: the cell is the contract.
    const half = Math.floor((foot.x - 2) / TEXEL)
    l = Math.max(l, ox - half); r = Math.min(r, ox + half - 1)
    const h = Math.min(b - t + 1, Math.floor((foot.y - 1) / TEXEL), limit), w = r - l + 1; t = b - h + 1
    const lift = posed.air ? Math.max(1, oy - b) : 0
    const dy = Math.max(1, foot.y + 1 - (h + lift) * TEXEL), dx = mirror ? foot.x - (r + 1 - ox) * TEXEL : foot.x - (ox - l) * TEXEL
    const place = (v: V): V => { const p = out.project(v), x = (p[0] - ox) * TEXEL; return [Math.max(0, Math.min(cell - 1, Math.round(foot.x + (mirror ? -x : x)))), Math.max(0, Math.min(cell - 1, Math.round(dy + (p[1] - t) * TEXEL))), p[2]] }
    let key = `${w}x${h}${mirror ? 'm' : ''}:`, sum = 2166136261
    for (let y = t; y <= t + h - 1; y++) for (let x = l; x <= r; x++) { sum ^= g.px[y * grid + x]!; sum = Math.imul(sum, 16777619) }
    key += sum >>> 0
    return { grid: g, left: l, top: t, w, h, dx, dy, mirror, key, points: { nearHand: place(points.nearHand), farHand: place(points.farHand), weaponTip: place(points.weaponTip), chest: place(points.chest), head: place(points.head) } }
  }

  const names = q.names.filter((n) => q.actions[n]), drawn = new Map(names.map((n) => [n, q.actions[n]!.frames.map((_, i) => draw(n, i))]))
  const pal = palette(q.colours, q.game).map((c) => (c ? hexToRgb(c) : null))

  // The key frame's eyes make the blinks: the texels of ink on her face.
  const keyName = names.includes('idle') ? 'idle' : names[0]!, key = drawn.get(keyName)![0]!, isEye = (v: number): boolean => v > 0 && Math.floor((v - 1) / TONE_COUNT) + 1 === MAT.ink
  const eyes = (d: Drawn): { x: number; y: number; w: number; h: number; on: boolean[] } | null => {
    let l = 1e9, r = -1, t = 1e9, b = -1
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (isEye(d.grid.px[(d.top + y) * d.grid.w + d.left + x]!)) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    if (r < 0) return null
    const on: boolean[] = []
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) on.push(isEye(d.grid.px[(d.top + y) * d.grid.w + d.left + x]!))
    const w = r - l + 1
    return { x: d.dx + (d.mirror ? d.w - l - w : l) * TEXEL, y: d.dy + t * TEXEL, w, h: b - t + 1, on }
  }
  const keyEyes = eyes(key), at = keyEyes ?? { x: key.points.head[0] - 6, y: key.points.head[1] - 3, w: 4, h: 2, on: [] }

  // Shelves, tallest first; the same picture is packed once.
  const unique = new Map<string, Drawn>()
  for (const list of drawn.values()) for (const d of list) if (!unique.has(d.key)) unique.set(d.key, d)
  // Near square for a few frames, never wider than 1536: a single pose shouldn't cost a full page of memory.
  let area = 0, widest = 7 * (at.w * TEXEL + 2)
  for (const d of unique.values()) { area += (d.w * TEXEL + 2) * (d.h * TEXEL + 2); widest = Math.max(widest, d.w * TEXEL) }
  const W = Math.min(1536, Math.max(widest + 4, Math.ceil(Math.sqrt(area) * 1.12)))
  const spots = new Map<string, { page: number; x: number; y: number }>(), heights: number[] = []
  let page = 0, x = 2, y = 2, shelf = 0
  for (const d of [...unique.values()].sort((a, b) => b.h - a.h || b.w - a.w || (a.key < b.key ? -1 : 1))) {
    const w = d.w * TEXEL, h = d.h * TEXEL
    if (x + w + 2 > W) { x = 2; y += shelf + 2; shelf = 0 }
    if (y + h + 2 > 2048) { heights[page] = 2048; page++; x = 2; y = 2; shelf = 0 }
    spots.set(d.key, { page, x, y }); x += w + 2; shelf = Math.max(shelf, h); heights[page] = Math.min(2048, y + shelf + 2)
  }
  const faceH = at.h * TEXEL, faceW = at.w * TEXEL, faceNames = ['blink-half', 'blink-closed', 'focus', 'pain', 'joy', 'shout', 'weary']
  let faceSpot = { page, x: 2, y: y + shelf + 2 }
  if (faceSpot.y + faceH + 2 > 2048) { page++; faceSpot = { page, x: 2, y: 2 } }
  heights[page] = Math.max(heights[page] ?? 0, faceSpot.y + faceH + 2)
  const pages: StandInPage[] = heights.map((h) => ({ width: W, height: h, data: new Uint8ClampedArray(W * h * 4) }))
  const block = (p: number, X: number, Y: number, c: readonly number[]): void => {
    const { data } = pages[p]!
    for (let j = 0; j < TEXEL; j++) for (let i = 0; i < TEXEL; i++) { const k = ((Y + j) * W + X + i) * 4; data[k] = c[0]!; data[k + 1] = c[1]!; data[k + 2] = c[2]!; data[k + 3] = 255 }
  }
  for (const [k, d] of unique) {
    const s = spots.get(k)!
    for (let v = 0; v < d.h; v++) for (let u = 0; u < d.w; u++) {
      const c = pal[d.grid.px[(d.top + v) * d.grid.w + d.left + u]!]
      if (c) block(s.page, s.x + (d.mirror ? d.w - 1 - u : u) * TEXEL, s.y + v * TEXEL, c)
    }
  }
  const skin = pal[1 + (MAT.skin - 1) * TONE_COUNT + 3]!, ink = pal[1 + (MAT.ink - 1) * TONE_COUNT + 3]!, clampBox = (b: SetBox): SetBox => {
    const X = Math.max(0, Math.min(cell - b.w, b.x)), Y = Math.max(0, Math.min(cell - b.h, b.y)); return { ...b, x: X, y: Y }
  }
  const place = clampBox({ x: at.x, y: at.y, w: faceW, h: faceH }), faces: StandInSet['faces'] = {}
  if (keyEyes) faceNames.forEach((name, n) => {
    const X = 2 + n * (faceW + 2), shown = (row: number): boolean => name === 'blink-half' || name === 'focus' || name === 'weary' ? row > 0 : name === 'joy' ? row === 0 : name === 'shout' ? true : row === at.h - 1
    for (let v = 0; v < at.h; v++) for (let u = 0; u < at.w; u++) if (at.on[v * at.w + u]) block(faceSpot.page, X + (key.mirror ? at.w - 1 - u : u) * TEXEL, faceSpot.y + v * TEXEL, shown(v) ? ink : skin)
    faces[name] = { page: faceSpot.page, x: X, y: faceSpot.y, w: faceW, h: faceH, dx: 0, dy: 0, place }
  })

  const actions: Record<string, SetAction> = {}
  for (const n of names) {
    const a = q.actions[n]!
    actions[n] = { loop: a.loop, events: { ...a.events }, frames: a.frames.map((posed, i): SetFrame => {
      const d = drawn.get(n)![i]!, s = spots.get(d.key)!, w = d.w * TEXEL, h = d.h * TEXEL, e = a.locked && keyEyes ? eyes(d) : null
      // A blink patch may sit only where the drawn eyes match the key's exactly.
      const locked = !!e && !!keyEyes && e.w === keyEyes.w && e.h === keyEyes.h && e.on.every((v, k) => v === keyEyes.on[k])
      const p = d.points, near = p.nearHand, tip = p.weaponTip, armed = posed.hold !== 'none'
      const box = { x: Math.max(d.dx, Math.min(d.dx + w - 14, near[0] - 7)), y: Math.max(d.dy, Math.min(d.dy + h - 14, near[1] - 7)), w: 14, h: 14 }
      return {
        page: s.page, x: s.x, y: s.y, w, h, dx: d.dx, dy: d.dy, ms: posed.ms, headLocked: locked, ...(locked ? { headOffset: { x: e.x - keyEyes.x, y: e.y - keyEyes.y } } : {}),
        ...(armed ? { grip: { x: near[0], y: near[1], angle: Math.round((Math.atan2(near[1] - tip[1], near[0] - tip[0]) * 180 / Math.PI + 360) % 360) }, off: { x: p.farHand[0], y: p.farHand[1] }, handOcclusion: box } : {}),
        ...(posed.cast ? { cast: { x: tip[0], y: tip[1] } } : {}), hold: posed.hold, air: posed.air ?? false, hit: { x: p.chest[0], y: p.chest[1] },
        bounds: { left: d.dx, right: d.dx + w - 1, top: d.dy, bottom: d.dy + h - 1, width: w, height: h }, ...(posed.view === 'battle' || n !== 'turnaround' ? {} : { view: posed.view }),
      }
    }) }
  }
  for (const [name, real] of Object.entries(q.alias ?? {})) if (actions[real] && !actions[name]) actions[name] = actions[real]!
  const hx = Math.min(key.points.head[0] - 27, place.x), hy = Math.min(key.points.head[1] - 45, place.y), headBox = clampBox({ x: hx, y: hy, w: Math.max(54, place.x + place.w - hx), h: Math.max(63, place.y + place.h - hy) })
  return {
    pages,
    set: {
      outfitId: q.id, revision: 1, profile: q.profile ?? 'stand-in', cell, logicalCell: cell / 4, foot, headBox, faceBox: place, hit: { x: key.points.chest[0], y: key.points.chest[1] },
      pages: pages.map((p, i) => ({ path: `stand-in/${q.id}-${i}.png`, width: p.width, height: p.height })), faces, actions,
    },
  }
}

/** Long things she leans on when she's down on one knee; a blade is planted point first instead. */
const LEANS: ReadonlySet<string> = new Set(['lance', 'staff', 'axe', 'hammer', 'wand', 'bow', 'fan'])
/** A broken arm hangs: nothing in its hand, and it takes no part in what she's doing. */
const LIMP = { swing: 2, out: 7, bend: 9, twist: 0 }
/** The figure as a subject: a weapon is drawn only in fight frames that show one, in a hand that can hold it. */
export const figure = (spec: FigureSpec): Subject => ({
  sculpt: (out, { posed, action, flipped }) => {
    const sides: Readonly<Record<string, string>> = flipped ? { left: 'farArm', right: 'nearArm' } : { left: 'nearArm', right: 'farArm' }
    const broken = spec.outfit.broken?.map((part) => sides[part] ?? part), lost = (part: string): boolean => broken?.includes(part) ?? false
    const fight = posed.view === 'battle', armed = fight && posed.hold !== 'none', gun = spec.weapon === 'gun' || spec.weapon === 'cannon'
    const weapon = armed && !lost('nearArm') ? spec.weapon : undefined, second = armed && !lost('farArm') ? spec.second : undefined
    const shield = fight && !['leave', 'down', 'kneel'].includes(action) && !lost('farArm') ? spec.shield : undefined
    // A gun follows the forearm: level when she fires, low when she doesn't.
    let pose = weapon && gun ? { ...posed.pose, grip: action.endsWith('shoot') ? 4 : -18 } : weapon && action === 'broken' && LEANS.has(weapon) ? { ...posed.pose, grip: 134 } : posed.pose
    if (!pose.fall && (lost('nearArm') || lost('farArm'))) pose = { ...pose, ...(lost('nearArm') ? { nearArm: LIMP } : {}), ...(lost('farArm') ? { farArm: LIMP } : {}) }
    return sculpt(out, { traits: spec.traits, outfit: broken ? { ...spec.outfit, broken } : spec.outfit, ...(weapon ? { weapon } : {}), ...(second ? { second } : {}), ...(shield ? { shield } : {}) }, pose)
  },
})
export { ACTIONS }

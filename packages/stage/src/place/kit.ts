// What a place is built from. A kit answers to names: its floors, its pieces, its walls and its buildings. `drawnKit` draws
// one in code, on small pixel textures, in four looks: a modern city, a kingdom, a ship and a planet, each in its biomes and
// seasons (`palette.ts`). `packKit` puts the look pipeline's packs (a glb of named pieces) over it, so a place is dressed by the
// pack where there's a piece for it.
import {
  BufferGeometry, Color, ConeGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, type CanvasTexture, type Object3D,
} from 'three'
import type { PlaceBuilding } from '../formats/index.js'
import { windy } from '../look/atmos.js'
import type { LookKit } from '../look/kit.js'
import { box, cylinder, pixelGround, pixelTex, seeded, solid } from '../look/props.js'
import type { LightTint } from './light.js'
import { KIT_THEMES, kitPalette, type KitOptions, type KitPalette, type KitTheme, type Pattern, type Theme } from './palette.js'
import { seeThrough } from './seeThrough.js'

export { KIT_THEMES, type KitTheme }

/** Metres a storey, and how tall an indoor wall stands. */
export const STOREY_HEIGHT = 3
export const WALL_HEIGHT = 2.7

/** A light a piece gives off: it sits at the mesh it's on. */
export interface Lamp { colour: string; power: number; reach: number }

export interface PlaceKit {
  readonly id: string
  /** A floor's material, laid over the ground by the metre. Throws when it has none of that name. */
  floor(name: string): MeshStandardMaterial
  /** What a wall, and the side of a raised floor, is made of. */
  wall(kind: 'wall' | 'edge'): MeshStandardMaterial
  /** A piece standing at the middle of nothing, facing the front. A light it gives off is in `userData.lamp`. */
  piece(name: string): Object3D
  /** A building with its middle at nothing, facing the front. */
  building(spec: Pick<PlaceBuilding, 'id' | 'w' | 'd' | 'storeys' | 'door' | 'style'>): Object3D
  /** The names it answers to, for a game's own tests. */
  readonly names: { floors: readonly string[]; pieces: readonly string[] }
  /** How lit its windows, lamps and screens are, from 0 to 1. */
  lamps(level: number): void
  /** The grass that grows on its grass floor, darkest first, or `null` for none (under snow). The plain green when it's left out. */
  readonly tufts?: readonly string[] | null
  /** How its world tints the light outdoors: a planet's own sky. */
  readonly tint?: LightTint
  /** False when the seasons don't reach it: the ship's deck. */
  readonly seasons?: boolean
  /** The colours of what falls in its world, by the weather: snow (or ash), autumn's leaves, spring's petals. */
  readonly falls?: KitPalette['falls']
  dispose(): void
}

export const DRAWN_PIECES = ['tree', 'pine', 'bush', 'flowers', 'planter', 'lamp', 'lantern', 'bench', 'table', 'chair', 'stool', 'counter', 'shelf', 'bed', 'desk', 'screen', 'crate', 'barrel', 'sign', 'board', 'stall', 'fountain', 'rail', 'arch', 'banner', 'plant'] as const
export type DrawnPiece = (typeof DRAWN_PIECES)[number]

const pick = <T>(all: readonly T[], i: number): T => all[((Math.floor(i) % all.length) + all.length) % all.length]!
const N = 64
/** Two metres of floor, 64 texels across, that meets itself on every side. */
function floorTexture(pattern: Pattern, colours: readonly string[]): CanvasTexture {
  if (pattern === 'grass') return pixelGround(colours, 256, 7)
  const rnd = seeded(pattern.length * 97 + colours.length)
  return pixelTex((g) => {
    const dot = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h) }, last = colours.at(-1)!
    // Every slab is one of the first few colours, with a light top edge, a dark foot and a little wear.
    const slab = (x: number, y: number, w: number, h: number, c: string) => {
      dot(x, y, w, h, c)
      for (let i = 0; i < (w * h) / 26; i++) dot(x + Math.floor(rnd() * w), y + Math.floor(rnd() * h), 1, 1, pick(colours.slice(0, 3), rnd() * 9))
      g.globalAlpha = 0.28; dot(x, y, w, 1, '#ffffff'); dot(x, y + h - 1, w, 1, '#000000'); g.globalAlpha = 1
    }
    dot(0, 0, N, N, last)
    if (pattern === 'slabs' || pattern === 'tiles') { const s = pattern === 'slabs' ? 32 : 16; for (let y = 0, r = 0; y < N; y += s, r++) for (let x = 0, c = 0; x < N; x += s, c++) slab(x, y, s - 1, s - 1, pattern === 'tiles' ? pick(colours, (r + c) % 2) : pick(colours.slice(0, 3), r * 2 + c)) }
    if (pattern === 'cobbles') for (let r = 0; r < 8; r++) for (let c = -1; c < 7; c++) { const w = 10, x = c * w + (r % 2) * 5; for (const at of [x, x + N]) if (at < N && at + w > 0) slab(at, r * 8, w - 1, 7, pick(colours.slice(0, 3), r * 3 + ((c + 7) % 6))) }
    if (pattern === 'planks') for (let r = 0; r < 8; r++) { const seam = (r * 23) % N; dot(0, r * 8, N, 7, pick(colours.slice(0, 3), r)); for (let i = 0; i < 12; i++) dot(Math.floor(rnd() * N), r * 8 + 1 + Math.floor(rnd() * 5), 5, 1, pick(colours.slice(0, 3), r + 1)); g.globalAlpha = 0.22; dot(0, r * 8, N, 1, '#ffffff'); g.globalAlpha = 1; dot(seam, r * 8, 1, 7, last) }
    if (pattern === 'plates') for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { slab(c * 32, r * 32, 31, 31, pick(colours.slice(0, 3), r + c)); for (const [x, y] of [[3, 3], [27, 3], [3, 27], [27, 27]] as const) dot(c * 32 + x, r * 32 + y, 2, 2, last) }
    if (pattern === 'road') { dot(0, 0, N, N, colours[0]!); for (let i = 0; i < 420; i++) dot(Math.floor(rnd() * N), Math.floor(rnd() * N), 2, 1, pick(colours.slice(0, 3), rnd() * 9)) }
    if (pattern === 'water') { dot(0, 0, N, N, colours[0]!); for (let i = 0; i < 90; i++) { const w = 4 + Math.floor(rnd() * 12), x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), c = pick(colours, 1 + rnd() * 2.2); dot(x, y, w, 1, c); dot(x - N, y, w, 1, c) } }
    if (pattern === 'cloth') { dot(0, 0, N, N, colours[0]!); for (let y = 0; y < N; y += 2) for (let x = (y / 2) % 2; x < N; x += 2) dot(x, y, 1, 1, colours[1]!); for (let y = 0; y < N; y += 16) for (let x = 0; x < N; x += 16) { dot(x + 7, y + 5, 2, 6, last); dot(x + 5, y + 7, 6, 2, last) } }
  }, N, N)
}

/** The modules of a building's front: 2 m by a storey each, side by side on one page, and the same page of what glows. */
const MODULES = ['wall', 'window', 'lit', 'door', 'shop', 'hall'] as const
type Module = (typeof MODULES)[number]
const MW = 64, MH = 96
function frontPage(f: Theme['front'], accent: string): { map: CanvasTexture; glow: CanvasTexture } {
  const rnd = seeded(31)
  const page = (glows: boolean) => pixelTex((g) => {
    const dot = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
    if (glows) dot(0, 0, MW * MODULES.length, MH, '#000000')
    MODULES.forEach((m, i) => {
      const o = i * MW
      if (!glows) {
        dot(o, 0, MW, MH, f.wall[0]!)
        if (f.pattern === 'brick') for (let r = 0; r < MH / 4; r++) for (let c = -1; c < 8; c++) { const x = Math.max(0, c * 8 + (r % 2) * 4), end = Math.min(MW, c * 8 + (r % 2) * 4 + 7); if (end > x) dot(o + x, r * 4, end - x, 3, pick(f.wall, r * 5 + ((c + 8) % 8) * 3)) }
        if (f.pattern === 'plaster') { for (let k = 0; k < 260; k++) dot(o + Math.floor(rnd() * (MW - 2)), Math.floor(rnd() * MH), 2, 1, pick(f.wall, rnd() * 9)); dot(o, 0, 3, MH, f.trim); dot(o + MW - 3, 0, 3, MH, f.trim) }
        if (f.pattern === 'panels') { for (let y = 0; y < MH; y += 32) for (let x = 0; x < MW; x += 32) { dot(o + x, y, 31, 31, pick(f.wall, x / 32 + y / 32)); dot(o + x + 2, y + 2, 1, 1, f.frame); dot(o + x + 28, y + 28, 1, 1, f.frame) } }
        // A band at each floor, and a plinth's shadow at the foot.
        dot(o, 0, MW, 4, f.trim); g.globalAlpha = 0.35; dot(o, 4, MW, 2, '#000000'); dot(o, MH - 6, MW, 6, '#000000'); g.globalAlpha = 1
      }
      const pane = (x: number, y: number, w: number, h: number, on: boolean) => {
        if (glows) { if (on) dot(o + x, y, w, h, f.lit); return }
        dot(o + x - 3, y - 3, w + 6, h + 6, f.trim); dot(o + x - 1, y - 1, w + 2, h + 2, f.frame); dot(o + x, y, w, h, f.glass)
        g.globalAlpha = 0.4; for (let k = 0; k < Math.min(w, h) - 2; k++) dot(o + x + k, y + h - 2 - k, 2, 1, '#ffffff'); g.globalAlpha = 1
        dot(o + x + Math.floor(w / 2) - 1, y, 2, h, f.frame); dot(o + x, y + Math.floor(h * 0.42), w, 2, f.frame); dot(o + x - 4, y + h + 3, w + 8, 3, f.trim)
      }
      if (m === 'window' || m === 'lit') pane(18, 26, 28, 38, m === 'lit')
      if (m === 'shop') { pane(7, 34, 50, 46, true); if (!glows) for (let k = 0; k < 8; k++) dot(o + k * 8, 18, 8, 12, k % 2 ? accent : f.trim) }
      if (m === 'hall') { pane(12, 14, 14, 62, true); pane(38, 14, 14, 62, true) }
      if (m === 'door') {
        if (glows) { dot(o + 24, 38, 16, 9, f.lit); return }
        dot(o + 14, 26, 36, 70, f.trim); dot(o + 17, 30, 30, 66, f.frame); dot(o + 19, 50, 26, 46, f.door); dot(o + 24, 38, 16, 9, f.glass)
        g.globalAlpha = 0.3; dot(o + 22, 54, 9, 16, '#000000'); dot(o + 33, 54, 9, 16, '#000000'); dot(o + 22, 75, 9, 16, '#000000'); dot(o + 33, 75, 9, 16, '#000000'); g.globalAlpha = 1; dot(o + 41, 73, 2, 3, accent)
      }
    })
  }, MW * MODULES.length, MH)
  return { map: page(false), glow: page(true) }
}

/** A flat shape from quads: each its four corners (bottom left first, counter-clockwise from the front) and its own part of the page. */
export function quads(all: readonly { at: readonly (readonly [number, number, number])[]; uv: readonly [number, number, number, number] }[]): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], nrm: number[] = []
  for (const q of all) {
    const [a, b, c] = q.at as unknown as readonly [readonly number[], readonly number[], readonly number[]], d: readonly number[] | undefined = q.at[3], [u0, v0, u1, v1] = q.uv
    const e = b.map((v, i) => v - a[i]!), f = (d ?? c).map((v, i) => v - a[i]!), n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], long = Math.hypot(...n) || 1
    const corners: [readonly number[], number, number][] = [[a, u0, v0], [b, u1, v0], [c, u1, v1], ...(d ? [[a, u0, v0], [c, u1, v1], [d, u0, v1]] as [readonly number[], number, number][] : [])]
    for (const [p, u, v] of corners) { pos.push(...p); uv.push(u, v); nrm.push(...n.map((x) => x / long)) }
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new Float32BufferAttribute(nrm, 3))
  out.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return out
}

/** A drawn kit's look, in one of its biomes and a season, and tinted as you like: `KitOptions`. */
export type DrawnKitOptions = KitOptions

/** A theme painted with a palette. With no biome and no season, it's the theme itself. */
function painted(theme: KitTheme, p: KitPalette, asIs: boolean): Theme {
  const t: Theme = KIT_THEMES[theme]
  if (asIs) return t
  const floor = (name: string, colours: readonly string[]) => [t.floors[name]![0], colours] as const
  return { ...t, floors: { ...t.floors, path: floor('path', p.path), road: floor('road', p.road), grass: floor('grass', p.grass), water: floor('water', p.water) }, front: { ...t.front, wall: p.wall }, roof: { ...t.roof, colours: p.roof }, leaf: p.leaf }
}

export function drawnKit(theme: KitTheme, options: DrawnKitOptions = {}): PlaceKit {
  const look = kitPalette(theme, options), asIs = options.biome === undefined && (options.season === undefined || !look.seasons)
  const t: Theme = painted(theme, look, asIs), made = new Map<string, MeshStandardMaterial>(), glowing = new Map<MeshStandardMaterial, number>(), { paint } = look
  /** One material a name, so everything made of it is drawn at once. What stands up can be seen through when you're behind it. */
  const make = (name: string, how: () => ConstructorParameters<typeof MeshStandardMaterial>[0], flat = false): MeshStandardMaterial => {
    const had = made.get(name)
    if (had) return had
    const m = new MeshStandardMaterial({ roughness: 0.9, ...how() })
    m.name = name
    // The kit's to free, not a scene's.
    m.userData.original = true
    if (!flat) seeThrough(m)
    made.set(name, m)
    return m
  }
  const wood = () => make('wood', () => ({ map: pixelTex((g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = y % 4 === 3 ? t.wood[3]! : pick(t.wood.slice(0, 3), x * 7 + y * 3 + Math.floor(y / 4) * 5); g.fillRect(x, y, 1, 1) } }, 16, 16) }))
  const metal = () => make('metal', () => ({ color: t.metal, roughness: 0.5, metalness: 0.4 }))
  const stone = () => make('stone', () => ({ map: pixelTex((g) => { g.fillStyle = t.stone[3]!; g.fillRect(0, 0, 16, 16); for (const [x, y, w, h, c] of [[0, 0, 7, 4, 0], [8, 0, 8, 4, 1], [0, 5, 4, 5, 2], [5, 5, 6, 5, 0], [12, 5, 4, 5, 1], [0, 11, 8, 5, 1], [9, 11, 7, 5, 2]] as const) { g.fillStyle = t.stone[c]!; g.fillRect(x, y, w, h) } }, 16, 16) }))
  const leaf = () => { const m = make('leaf', () => ({ map: pixelGround(t.leaf, 64, 3) })); if (!m.userData.windy) { windy(m, 0.012); seeThrough(m) } return m }
  const bark = () => make('bark', () => ({ color: t.bark })), accent = () => make('accent', () => ({ color: t.accent, roughness: 0.6 }))
  const cloth = () => make('cloth', () => ({ map: pixelTex((g) => { for (let i = 0; i < 16; i++) { g.fillStyle = t.cloth[i % 4 < 2 ? 0 : 1]; g.fillRect(i, 0, 1, 4) } }, 16, 4), roughness: 0.95 })), plain = () => make('plain', () => ({ color: t.cloth[0], roughness: 0.95 })), sheet = () => make('sheet', () => ({ color: t.cloth[1], roughness: 0.95 }))
  const petals = () => make('petals', () => ({ map: pixelTex((g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = pick([...t.bloom, t.leaf[2]!], x * 3 + y * 5 + ((x * y) % 3)); g.fillRect(x, y, 1, 1) } }, 8, 8) }))
  const glow = (name: string, colour: string, most: number) => { const m = make(name, () => ({ color: colour, emissive: new Color(colour), emissiveIntensity: 0 })); glowing.set(m, most); return m }
  const bulb = () => glow('bulb', t.glow, 1.7), shine = () => glow('shine', t.shine, 0.9)
  // A paint is a tint over the page, as the Farm paints each quarter.
  const frontMat = () => { const had = made.get('front'); if (had) return had; const { map, glow: lit } = frontPage(t.front, t.accent), m = make('front', () => ({ map, ...(paint.front && { color: paint.front }), emissive: new Color('#ffffff'), emissiveMap: lit, emissiveIntensity: 0 })); glowing.set(m, 0.72); return m }
  const roofMat = () => make('roof', () => ({ ...(paint.roof && { color: paint.roof }), map: pixelTex((g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = y % 4, k = (x + (Math.floor(y / 4) % 2) * 2) % 4; g.fillStyle = t.roof.kind !== 'pitched' ? pick(t.roof.colours.slice(0, 3), x * 5 + y * 3 + ((x * y) % 3)) : r === 3 ? t.roof.colours[3]! : k === 0 ? t.roof.colours[2]! : r === 0 ? t.roof.colours[1]! : t.roof.colours[0]!; g.fillRect(x, y, 1, 1) } }, 16, 16) }))

  const lamp = (at: Object3D, power: number, reach: number): Object3D => { at.userData.lamp = { colour: t.glow, power, reach } satisfies Lamp; return at }
  const group = (...all: Object3D[]): Group => { const g = new Group(); g.add(...all); return g }
  const blob = (r: number, squash = 0.86) => { const s = new SphereGeometry(r, 8, 6); s.scale(1, squash, 1); return s }
  const legs = (w: number, d: number, h: number, m: MeshStandardMaterial) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => solid(box(0.08, h, 0.08), m, x! * (w / 2 - 0.08), h / 2, z! * (d / 2 - 0.08)))
  const PIECES: Record<DrawnPiece, () => Object3D> = {
    tree: () => group(solid(cylinder(0.13, 0.22, 1.9, 7), bark(), 0, 0.95, 0), solid(blob(1.15), leaf(), 0, 2.7, 0), solid(blob(0.8), leaf(), -0.75, 2.25, 0.2), solid(blob(0.85), leaf(), 0.72, 2.35, -0.1), solid(blob(0.7), leaf(), 0.1, 3.45, 0)),
    pine: () => group(solid(cylinder(0.12, 0.18, 1, 6), bark(), 0, 0.5, 0), ...[[1.15, 1.5, 1.5], [0.9, 1.4, 2.4], [0.62, 1.3, 3.25]].map(([r, h, y]) => solid(new ConeGeometry(r, h, 8), leaf(), 0, y!, 0))),
    bush: () => group(solid(blob(0.5), leaf(), 0, 0.36, 0), solid(blob(0.36), leaf(), 0.42, 0.28, 0.08), solid(blob(0.34), leaf(), -0.4, 0.27, 0.05)),
    flowers: () => group(...[[0, 0, 0.2], [0.24, 0.1, 0.15], [-0.22, 0.12, 0.16], [0.06, -0.2, 0.15]].map(([x, z, r]) => solid(blob(r!, 0.8), petals(), x!, 0.16, z!))),
    planter: () => group(solid(box(1.5, 0.45, 0.5), stone(), 0, 0.22, 0), solid(blob(0.3), leaf(), -0.45, 0.6, 0), solid(blob(0.32), petals(), 0.02, 0.58, 0), solid(blob(0.3), leaf(), 0.48, 0.6, 0)),
    plant: () => group(solid(cylinder(0.2, 0.15, 0.36, 8), accent(), 0, 0.18, 0), solid(blob(0.36, 1.2), leaf(), 0, 0.78, 0)),
    lamp: () => group(solid(cylinder(0.05, 0.08, 2.9, 6), metal(), 0, 1.45, 0), solid(cylinder(0.24, 0.1, 0.1, 6), metal(), 0, 3.28, 0), lamp(solid(cylinder(0.17, 0.12, 0.34, 6), bulb(), 0, 3.05, 0), 15, 9)),
    lantern: () => group(solid(cylinder(0.11, 0.13, 0.05, 6), metal(), 0, 0.03, 0), lamp(solid(cylinder(0.09, 0.09, 0.2, 6), bulb(), 0, 0.15, 0), 3.2, 5), solid(cylinder(0.02, 0.12, 0.08, 6), metal(), 0, 0.29, 0)),
    bench: () => group(solid(box(1.6, 0.08, 0.45), wood(), 0, 0.45, 0), solid(box(1.6, 0.36, 0.07), wood(), 0, 0.72, -0.2), solid(box(0.08, 0.45, 0.42), metal(), -0.65, 0.22, 0), solid(box(0.08, 0.45, 0.42), metal(), 0.65, 0.22, 0)),
    table: () => group(solid(box(1.3, 0.08, 0.85), wood(), 0, 0.76, 0), ...legs(1.3, 0.85, 0.74, wood())),
    desk: () => group(solid(box(1.6, 0.08, 0.7), wood(), 0, 0.76, 0), solid(box(0.42, 0.7, 0.6), wood(), -0.55, 0.36, 0), ...legs(1.6, 0.7, 0.74, wood()).slice(1, 2), solid(box(0.5, 0.05, 0.34), sheet(), 0.2, 0.82, 0)),
    chair: () => group(solid(box(0.46, 0.07, 0.46), wood(), 0, 0.46, 0), solid(box(0.46, 0.5, 0.06), wood(), 0, 0.74, -0.2), ...legs(0.46, 0.46, 0.44, wood())),
    stool: () => group(solid(cylinder(0.22, 0.22, 0.09, 9), plain(), 0, 0.6, 0), solid(cylinder(0.04, 0.05, 0.56, 6), metal(), 0, 0.28, 0), solid(cylinder(0.17, 0.19, 0.04, 9), metal(), 0, 0.02, 0)),
    counter: () => group(solid(box(2, 0.95, 0.6), wood(), 0, 0.47, 0), solid(box(2.1, 0.08, 0.72), stone(), 0, 0.99, 0)),
    shelf: () => group(solid(box(1.5, 2, 0.05), wood(), 0, 1, -0.18), ...[0.08, 0.7, 1.32, 1.95].map((y) => solid(box(1.5, 0.06, 0.4), wood(), 0, y, 0)), ...Array.from({ length: 15 }, (_, i) => solid(box(0.12 + (i % 3) * 0.05, 0.26 + (i % 4) * 0.05, 0.22), [accent, plain, sheet, leaf][i % 4]!(), -0.6 + (i % 5) * 0.29, [0.27, 0.89, 1.51][Math.floor(i / 5)]!, 0))),
    bed: () => group(solid(box(1.3, 0.34, 2.05), wood(), 0, 0.2, 0), solid(box(1.24, 0.2, 1.98), sheet(), 0, 0.44, 0), solid(box(1.28, 0.1, 1.25), plain(), 0, 0.54, 0.38), solid(box(0.8, 0.14, 0.4), sheet(), 0, 0.6, -0.72), solid(box(1.3, 0.9, 0.08), wood(), 0, 0.5, -1.02)),
    screen: () => group(solid(box(1.1, 0.7, 0.5), metal(), 0, 0.35, 0), solid(box(1.2, 0.8, 0.08), metal(), 0, 1.15, -0.1), lamp(solid(box(1.08, 0.68, 0.03), shine(), 0, 1.15, -0.04), 4, 4)),
    crate: () => group(solid(box(0.8, 0.8, 0.8), wood(), 0, 0.4, 0), ...[0.06, 0.74].flatMap((y) => [solid(box(0.86, 0.1, 0.86), wood(), 0, y, 0)])),
    barrel: () => group(solid(cylinder(0.34, 0.3, 0.84, 10), wood(), 0, 0.42, 0), solid(cylinder(0.35, 0.35, 0.06, 10), metal(), 0, 0.64, 0), solid(cylinder(0.33, 0.33, 0.06, 10), metal(), 0, 0.2, 0)),
    sign: () => group(solid(cylinder(0.05, 0.06, 1.7, 6), wood(), 0, 0.85, 0), solid(box(0.95, 0.42, 0.07), accent(), 0, 1.5, 0.04), solid(box(0.8, 0.27, 0.02), sheet(), 0, 1.5, 0.09)),
    board: () => group(...[-0.75, 0.75].map((x) => solid(box(0.09, 1.7, 0.09), wood(), x, 0.85, 0)), solid(box(1.6, 0.95, 0.07), wood(), 0, 1.25, 0), ...[[-0.45, 1.36], [0.02, 1.2], [0.46, 1.34]].map(([x, y]) => solid(box(0.34, 0.42, 0.02), sheet(), x!, y!, 0.05))),
    stall: () => group(...[[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].map(([x, z]) => solid(box(0.1, 2.2, 0.1), wood(), x!, 1.1, z!)), solid(box(2.5, 0.85, 0.95), wood(), 0, 0.42, 0), (() => { const a = solid(box(2.9, 0.07, 1.75), cloth(), 0, 2.3, 0.05); a.rotation.x = 0.2; return a })(), ...Array.from({ length: 9 }, (_, i) => solid(blob(0.15), [petals, accent, leaf][i % 3]!(), -0.95 + i * 0.235, 0.95, (i % 2) * 0.28 - 0.1))),
    fountain: () => group(solid(cylinder(1.4, 1.5, 0.5, 14), stone(), 0, 0.25, 0), solid(cylinder(1.2, 1.2, 0.06, 14), kit.floor('water'), 0, 0.5, 0), solid(cylinder(0.16, 0.26, 1.2, 8), stone(), 0, 0.9, 0), solid(cylinder(0.62, 0.22, 0.2, 12), stone(), 0, 1.5, 0), solid(cylinder(0.5, 0.5, 0.04, 12), kit.floor('water'), 0, 1.6, 0)),
    rail: () => group(solid(box(2, 0.08, 0.08), metal(), 0, 0.95, 0), solid(box(2, 0.05, 0.05), metal(), 0, 0.5, 0), ...[-0.95, 0, 0.95].map((x) => solid(box(0.08, 0.95, 0.08), metal(), x, 0.47, 0))),
    arch: () => group(...[-1.6, 1.6].map((x) => solid(box(0.5, 3, 0.5), stone(), x, 1.5, 0)), solid(box(4.1, 0.5, 0.6), stone(), 0, 3.2, 0), solid(box(1.6, 0.5, 0.1), accent(), 0, 3.2, 0.32)),
    banner: () => group(solid(cylinder(0.05, 0.06, 3.4, 6), wood(), 0, 1.7, 0), solid(box(0.9, 0.06, 0.06), accent(), 0.32, 3.2, 0), solid(box(0.72, 1.5, 0.04), cloth(), 0.36, 2.42, 0), (() => { const ring = new Mesh(new TorusGeometry(0.16, 0.04, 6, 10), accent()); ring.position.set(0.36, 2.5, 0.05); ring.userData.static = true; return ring })()),
  }
  const leaning = (o: Object3D, x: number, z: number): Object3D => { o.rotation.x = x; o.rotation.z = z; return o }
  if (theme === 'planet') Object.assign(PIECES, {
    // A tree is a stalk with a cap, and pods under it that glow at night; a pine is a cluster of crystal.
    tree: () => group(solid(cylinder(0.1, 0.2, 2.7, 6), bark(), 0, 1.35, 0), solid(cylinder(1.35, 0.45, 0.42, 9), leaf(), 0, 2.85, 0), solid(blob(1.05, 0.38), leaf(), 0, 3.05, 0),
      leaning(solid(cylinder(0.05, 0.08, 1.1, 5), bark(), 0.42, 1.75, 0.1), 0, -0.6), solid(cylinder(0.72, 0.28, 0.28, 8), leaf(), 0.86, 2.2, 0.12),
      ...[[0.55, 0.3], [-0.6, 0.2], [0.1, -0.62], [-0.2, 0.7]].map(([x, z]) => solid(blob(0.12, 1.3), bulb(), x!, 2.45, z!))),
    pine: () => group(...[[0.42, 3.4, 0, 0, 0, 0], [0.3, 2.3, 0.45, 0.1, 0, -0.28], [0.28, 2, -0.42, -0.1, 0, 0.32], [0.22, 1.5, 0.08, 0.44, 0.34, 0]].map(([r, h, x, z, lx, lz]) => leaning(solid(new ConeGeometry(r!, h!, 5), leaf(), x!, h! / 2, z!), lx!, lz!)), solid(blob(0.22), shine(), 0, 0.12, 0)),
  } satisfies Partial<Record<DrawnPiece, () => Object3D>>)

  const kit: PlaceKit = {
    id: theme,
    names: { floors: Object.keys(t.floors), pieces: DRAWN_PIECES },
    ...(look.tufts !== undefined && { tufts: look.tufts }), ...(look.sky && { tint: look.sky }), seasons: look.seasons, falls: look.falls,
    floor(name) {
      const said = t.floors[name]
      if (!said) throw new Error(`The ${theme} kit has no floor called ${name}. It has ${Object.keys(t.floors).join(', ')}`)
      return make(`floor-${name}`, () => { const map = floorTexture(...said); if (said[0] === 'grass') map.repeat.setScalar(0.25); return { map, ...(said[0] === 'water' && { roughness: 0.25, metalness: 0.1 }) } }, true)
    },
    wall: (kind) => (kind === 'edge' ? stone() : make('room', () => ({ map: pixelTex((g) => {
      for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) { g.fillStyle = y < 3 ? t.front.trim : y > 33 ? (y === 34 ? t.front.trim : x % 8 === 0 ? t.wood[3]! : t.room.dado) : pick(t.room.wall, x * 5 + y * 3 + ((x * y) % 7)); g.fillRect(x, y, 1, 1) }
    }, 32, 48) }))),
    piece(name) {
      if (!Object.hasOwn(PIECES, name)) throw new Error(`The ${theme} kit has no piece called ${name}. It has ${DRAWN_PIECES.join(', ')}`)
      return PIECES[name as DrawnPiece]()
    },
    building({ id, w, d, storeys, door, style }) {
      const g = new Group(), seed = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), faces: Parameters<typeof quads>[0][number][] = []
      const uvOf = (m: Module): [number, number, number, number] => { const i = MODULES.indexOf(m), e = 0.02 / MODULES.length; return [(i + e) / MODULES.length, 0.001, (i + 1 - e) / MODULES.length, 0.999] }
      const side = (count: number, at: (i: number) => readonly [number, number], front: boolean, turn: number) => {
        for (let s = 0; s < storeys; s++) for (let i = 0; i < count; i++) {
          const [ax, az] = at(i), [bx, bz] = at(i + 1), y = s * STOREY_HEIGHT, n = (seed + s * 7 + i * 13 + turn * 5) % 5
          const m: Module = front && s === 0 && i === door ? 'door' : front && s === 0 && style === 'shop' ? 'shop' : front && style === 'hall' ? 'hall' : n === 0 && !front ? 'wall' : n % 2 ? 'window' : 'lit'
          faces.push({ at: [[ax, y, az], [bx, y, bz], [bx, y + STOREY_HEIGHT, bz], [ax, y + STOREY_HEIGHT, az]], uv: uvOf(m) })
        }
      }
      const x = w / 2, z = d / 2
      side(w / 2, (i) => [-x + i * 2, z], true, 0); side(w / 2, (i) => [x - i * 2, -z], false, 1); side(d / 2, (i) => [x, z - i * 2], false, 2); side(d / 2, (i) => [-x, -z + i * 2], false, 3)
      const top = storeys * STOREY_HEIGHT, o = 0.3
      if (t.roof.kind === 'pitched') {
        const rise = d * 0.34, slope = Math.hypot(z + o, rise * ((z + o) / z)), low = top - rise * (o / z), u = (w + 2 * o) / 2, wallUv = uvOf('wall')
        g.add(solid(quads([{ at: [[-x - o, low, z + o], [x + o, low, z + o], [x + o, top + rise, 0], [-x - o, top + rise, 0]], uv: [0, 0, u, slope / 2] }, { at: [[x + o, low, -z - o], [-x - o, low, -z - o], [-x - o, top + rise, 0], [x + o, top + rise, 0]], uv: [0, 0, u, slope / 2] }]), roofMat(), 0, 0, 0))
        faces.push({ at: [[x, top, z], [x, top, -z], [x, top + rise, 0]], uv: wallUv }, { at: [[-x, top, -z], [-x, top, z], [-x, top + rise, 0]], uv: wallUv })
        if (seed % 3) g.add(solid(box(0.6, 1.5, 0.6), stone(), x * 0.5, top + rise * 0.75, -z * 0.35))
      } else if (t.roof.kind === 'dome') {
        // A colony's roof: a flat top with a low rim, a dome on it, and a mast with a light.
        const dome = new SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
        dome.scale(x * 0.86, Math.min(w, d) * 0.3 + 0.5, z * 0.86)
        g.add(solid(box(w, 0.1, d), roofMat(), 0, top + 0.02, 0), ...[[0, z, w + 0.2, 0.2], [0, -z, w + 0.2, 0.2]].map(([a, b, c, e]) => solid(box(c!, 0.3, e!), stone(), a!, top + 0.1, b!)), ...[x, -x].map((a) => solid(box(0.2, 0.3, d), stone(), a, top + 0.1, 0)),
          solid(dome, roofMat(), 0, top + 0.05, 0), solid(cylinder(0.04, 0.06, 1.6, 5), metal(), x * 0.62, top + 0.8, -z * 0.55), solid(blob(0.12), bulb(), x * 0.62, top + 1.65, -z * 0.55))
      } else {
        g.add(solid(box(w, 0.1, d), roofMat(), 0, top + 0.02, 0), ...[[0, z, w + 0.24, 0.24], [0, -z, w + 0.24, 0.24]].map(([a, b, c, e]) => solid(box(c!, 0.55, e!), stone(), a!, top + 0.2, b!)), ...[x, -x].map((a) => solid(box(0.24, 0.55, d), stone(), a, top + 0.2, 0)), solid(box(1.2, 0.8, 1), metal(), x * 0.4, top + 0.45, -z * 0.3))
      }
      g.add(solid(quads(faces), frontMat(), 0, 0, 0))
      return g
    },
    lamps(level) { for (const [m, most] of glowing) m.emissiveIntensity = most * level; lit = level },
    dispose() { for (const m of made.values()) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose() } made.clear(); glowing.clear() },
  }
  let lit = 0
  // Something made after the lamps were set comes on with the rest.
  const { piece, building } = kit
  kit.piece = (name) => { const out = piece(name); kit.lamps(lit); return out }
  kit.building = (spec) => { const out = building(spec); kit.lamps(lit); return out }
  return kit
}

/** A look pack over a drawn kit: the pack's pieces by their own names, its houses where you hand it the builder, and the drawn
 * kit's for everything else. */
export function packKit(id: string, pack: LookKit, under: PlaceKit, more: { building?: PlaceKit['building'] } = {}): PlaceKit {
  const has = new Set(pack.names)
  for (const m of pack.materials) seeThrough(m)
  return {
    ...under, id, names: { floors: under.names.floors, pieces: [...pack.names, ...under.names.pieces] },
    piece: (name) => (has.has(name) ? pack.piece(name) : under.piece(name)),
    building: more.building ?? ((spec) => under.building(spec)),
    dispose() { pack.dispose(); under.dispose() },
  }
}

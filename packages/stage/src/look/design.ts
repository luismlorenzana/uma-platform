// Layouts live in designs.json. The private pack contributes geometry and the cast by layout id.
import type { Group } from 'three'
import type { LookKit } from './kit.js'
import type { LookScene } from './scene.js'
import type { HouseSpec } from './town.js'
import catalogue from './designs.json' with { type: 'json' }

type Point = [number, number, number]
interface Layout {
  version: 1
  id: string
  title: string
  light: LookScene['light']
  cameras: LookScene['cameras']
  tiles: [piece: string, x: number, z: number, columns: number, rows: number, height: number][]
  props: [piece: string, x: number, y: number, z: number, turn: number, scale: number][]
}
export interface Outdoors extends Layout {
  template: 'outdoors'
  houses: HouseSpec[]
  pieces: [name: string, x: number, z: number, turn: number, scale: number][]
  grove: { count: number; x: number; z: number; stride: number }
  market: boolean
  stalls: [number, number][]
  bunting: [Point, Point][]
  banners: [number, number, number, string, string][]
  braziers: [number, number][]
  shafts: Point[]
  clearings: [number, number, number, number][]
  petals: number
}
export interface Room extends Layout {
  template: 'room'
  walls: { rows: string[][]; start: Point; step: Point; turn: number; facing: Point }[]
  tables: [number, number][]
  lights: [number, number, number, number][]
  windows: [number, number][]
  dust: number
}
export type LookDesign = Outdoors | Room

/** A bad placement must fail before construction, while the last good scene is still mounted. */
export function readDesign(id: string, value: unknown): LookDesign {
  const fail = (field: string): never => { throw new Error(`Look design ${id}: invalid ${field}`) }
  const d = value as LookDesign
  if (!/^[a-z][a-z0-9-]{0,19}$/.test(id) || !d || d.version !== 1 || typeof d.title !== 'string' || !d.title.trim()) fail('header')
  const point = (p: readonly number[], size = 3) => Array.isArray(p) && p.length === size && p.every(Number.isFinite)
  const count = (n: number) => Number.isInteger(n) && n >= 0 && n <= 4096
  const name = (s: string) => typeof s === 'string' && /^[A-Za-z0-9_-]+$/.test(s)
  for (const camera of ['front', 'tactics', 'high'] as const) {
    const c = d.cameras?.[camera]
    if (!c || !point(c.target, 3) || !point([c.elevation, c.azimuth, c.distance, c.fov], 4) || c.distance <= 0 || c.fov <= 0 || c.fov >= 180) fail(camera)
  }
  if (!d.light?.key || !point(d.light.key.from) || !point(d.light.key.to) || !d.light.sky?.length || !Number.isFinite(d.light.exposure)) fail('light')
  const arrays = (values: number[][], size: number) => Array.isArray(values) && values.length <= 4096 && values.every(v => point(v, size))
  if (!d.light.hemi || !d.light.rim || !point(d.light.rim.dir, 2) || !d.light.post || !Array.isArray(d.light.sky) ||
      !point([d.light.key.intensity, d.light.key.box, d.light.hemi.intensity, d.light.rim.strength], 4)) fail('lighting')
  if (!Array.isArray(d.tiles) || !Array.isArray(d.props)) fail('placements')
  if (!count(d.props.length) || !count(d.tiles.length)) fail('placement count')
  let cells = 0
  for (const [piece, x, z, w, h, y] of d.tiles) {
    cells += w * h
    if (!name(piece) || !point([x, y, z]) || !count(w) || !count(h) || !w || !h || cells > 4096) fail('grid')
  }
  for (const [piece, x, y, z, turn, scale] of d.props)
    if (!name(piece) || !point([x, y, z, turn, scale], 5) || scale <= 0) fail('prop')
  if (d.template === 'outdoors') {
    if (!count(d.grove?.count) || !count(d.petals) || !Array.isArray(d.pieces)) fail('grove')
    for (const [piece, x, z, turn, scale] of d.pieces)
      if (!name(piece) || !point([x, z, turn, scale], 4) || scale <= 0) fail('piece')
    for (const h of d.houses) if (!point([h.x, h.z, h.turn ?? 0]) || ![h.w, h.d, h.storeys].every(n => count(n) && n > 0 && n <= 32) || h.w % 2 || h.d % 2) fail('house')
  } else if (d.template === 'room') {
    if (!count(d.dust) || !Array.isArray(d.walls) || !arrays(d.tables, 2) || !arrays(d.windows, 2) || !arrays(d.lights, 4)) fail('room')
    for (const w of d.walls) if (!Number.isFinite(w.turn) || !point(w.start) || !point(w.step) || !point(w.facing) || !w.rows[0]?.length ||
      w.rows.some(row => row.length !== w.rows[0]!.length || !row.every(name))) fail('wall')
  } else fail('template')
  return { ...d, id }
}

export const DESIGNS = Object.fromEntries(Object.entries(catalogue).map(([id, data]) =>
  [id, readDesign(id, data)])) as Record<keyof typeof catalogue, LookDesign>

/** Grid coordinates are the centre of the first tile. Props keep their height, yaw and scale. */
export function placeKit(root: Group, kit: LookKit, design: Layout) {
  for (const [piece, x, z, columns, rows, y] of design.tiles) {
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) root.add(kit.piece(piece, x + i * 2, y, z + j * 2))
  }
}

export function placeProps(root: Group, kit: LookKit, design: Layout) {
  for (const [name, x, y, z, turn, scale] of design.props) root.add(kit.piece(name, x, y, z, turn, scale))
}

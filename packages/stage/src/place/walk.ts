// Walking a place: from a tap to a way there, around whatever's solid, in straight lines where there's room. Pure.
import { LEVEL, reachable, SIDES, type Faces, type Grid, type Side, type Tile } from '../formats/index.js'
import { findPath } from '../world/path.js'
import { heightAt } from '../world/walk.js'

export interface Point { x: number; z: number }
/** Metres a second, and what she does when it's far. */
export const WALK = 2.6
export const HURRY = 4.4
/** Further than this, she hurries. */
const FAR = 7
/** How near a corner her middle may pass. */
const RADIUS = 0.32
const STEP: Readonly<Record<Side, Tile>> = { n: { x: 0, z: -1 }, e: { x: 1, z: 0 }, s: { x: 0, z: 1 }, w: { x: -1, z: 0 } }

export const middle = (t: Tile): Point => ({ x: t.x + 0.5, z: t.z + 0.5 })
export const tileAt = (p: Point): Tile => ({ x: Math.floor(p.x), z: Math.floor(p.z) })
/** The ground's height under a point, in metres. */
export const groundAt = (grid: Grid, p: Point): number => heightAt({ grid }, p.x, p.z) * LEVEL

/** Whether she can go straight from one point to another: flat, and clear for her whole width. */
export function clearWay(grid: Grid, a: Point, b: Point): boolean {
  const far = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(1, Math.ceil(far / 0.1)), from = tileAt(a), level = grid.level(from.x, from.z)
  for (let i = 0; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps, z = a.z + ((b.z - a.z) * i) / steps
    for (const [dx, dz] of [[-RADIUS, -RADIUS], [RADIUS, -RADIUS], [-RADIUS, RADIUS], [RADIUS, RADIUS]] as const) {
      const tx = Math.floor(x + dx), tz = Math.floor(z + dz)
      if (!grid.walkable(tx, tz) || grid.kind(tx, tz) !== 'floor' || grid.level(tx, tz) !== level) return false
    }
  }
  return true
}

/** The way from where she is to a tile, as the points she turns at. Null when there's none. */
export function wayTo(grid: Grid, from: Point, to: Tile): Point[] | null {
  const tiles = findPath(grid, tileAt(from), to)
  if (!tiles) return null
  const points = [from, ...tiles.slice(1).map(middle)]
  if (tiles.length === 1) points.push(middle(to))
  const out: Point[] = []
  for (let i = 0; i < points.length - 1;) {
    let next = i + 1
    for (let j = points.length - 1; j > i + 1; j--) if (clearWay(grid, points[i]!, points[j]!)) { next = j; break }
    out.push(points[next]!)
    i = next
  }
  return out
}

/** The tile she can get to that's nearest to one that was tapped. In front of it is nearer than beside it, so a tap on a roof
 * walks to the front of the house, and not up the alley. */
export function nearestTo(grid: Grid, from: Tile, want: Point): Tile | null {
  let best: Tile | null = null, near = Infinity
  for (const key of reachable(grid, from)) {
    const [x, z] = key.split(',').map(Number) as [number, number], far = ((x + 0.5 - want.x) * 1.5) ** 2 + (z + 0.5 - want.z) ** 2
    if (far < near - 1e-9) { near = far; best = { x, z } }
  }
  return best
}

/** The way to stand beside somebody: at her side before in front of her, and behind her only when there's nowhere else. */
export function wayBeside(grid: Grid, from: Point, who: Tile): Point[] | null {
  const here = tileAt(from), worse: Readonly<Record<Side, number>> = { w: 0, e: 0, s: 1.5, n: 4 }
  let best: { way: Point[]; cost: number } | null = null
  for (const side of SIDES) {
    const to = { x: who.x + STEP[side].x, z: who.z + STEP[side].z }
    if (!grid.walkable(to.x, to.z) || grid.level(to.x, to.z) !== grid.level(who.x, who.z)) continue
    const way = here.x === to.x && here.z === to.z ? [middle(to)] : wayTo(grid, from, to)
    if (!way) continue
    const cost = lengthOf(from, way) + worse[side]
    if (!best || cost < best.cost - 1e-9) best = { way, cost }
  }
  return best?.way ?? null
}
export function lengthOf(from: Point, way: readonly Point[]): number {
  let at = from, sum = 0
  for (const p of way) { sum += Math.hypot(p.x - at.x, p.z - at.z); at = p }
  return sum
}

/** The way she faces, going or looking by this much. She keeps the way she had when it's a close call, so a slant doesn't flicker. */
export function facing(dx: number, dz: number, was: Faces): Faces {
  const ax = Math.abs(dx), az = Math.abs(dz)
  if (ax + az < 1e-6) return was
  const across = was === 'left' || was === 'right' ? ax > az * 0.8 : ax > az * 1.25
  return across ? (dx < 0 ? 'left' : 'right') : dz < 0 ? 'back' : 'front'
}

/** Somebody on her way. `step` moves her by so many seconds, and says when she's there. */
export class Walk {
  private next = 0
  private readonly speed: number
  constructor(readonly way: readonly Point[], public at: Point, public faces: Faces) { this.speed = lengthOf(at, way) > FAR ? HURRY : WALK }
  get hurries(): boolean { return this.speed === HURRY }
  get there(): boolean { return this.next >= this.way.length }
  step(seconds: number): void {
    let left = this.speed * seconds
    while (left > 0 && !this.there) {
      const to = this.way[this.next]!, dx = to.x - this.at.x, dz = to.z - this.at.z, far = Math.hypot(dx, dz)
      this.faces = facing(dx, dz, this.faces)
      if (far <= left) { this.at = { ...to }; left -= far; this.next++ } else { this.at = { x: this.at.x + (dx / far) * left, z: this.at.z + (dz / far) * left }; left = 0 }
    }
  }
}

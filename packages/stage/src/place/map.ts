// Finding your way: a pin on the screen's edge that points at somewhere you can't see, and a small map of the places you've seen, laid
// side by side the way their doors join them. Pure.
import { doorTiles, placeGrid, type PlaceDesign, type Side } from '../formats/index.js'

/** Where a pin goes on the screen's edge, and which way it points (radians, 0 to the right, down positive), for a point on the screen
 * in CSS pixels. Null while the point is on the screen, where nothing's needed. */
export function edgePin(at: { x: number; y: number }, w: number, h: number, inset = 28): { x: number; y: number; angle: number } | null {
  if (at.x >= inset && at.x <= w - inset && at.y >= inset && at.y <= h - inset) return null
  const cx = w / 2, cy = h / 2, dx = at.x - cx, dy = at.y - cy, hw = Math.max(1, cx - inset), hh = Math.max(1, cy - inset)
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity)
  return { x: cx + dx * t, y: cy + dy * t, angle: Math.atan2(dy, dx) }
}

/** What the map shows of the places you've seen: each where its doors put it, in metres, with its floor as runs along each row. */
export interface MappedPlace { id: string; x: number; z: number; w: number; d: number; floor: { x: number; z: number; w: number }[]; here: boolean }
export interface RoadMap { places: MappedPlace[]; box: { x: number; z: number; w: number; d: number } }
/** Metres of road drawn between two places a door joins. */
const GAP = 3
const AWAY: Readonly<Record<Side, readonly [number, number]>> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }

/** The places seen so far, laid out from where you are along the doors between them. One that no seen door reaches goes below the rest. */
export function roadMap({ places, seen, here }: { places: readonly PlaceDesign[]; seen: readonly string[]; here: string }): RoadMap {
  const byId = new Map(places.map((p) => [p.id, p])), known = new Set([...seen, here].filter((id) => byId.has(id))), at = new Map<string, { x: number; z: number }>()
  const size = (p: PlaceDesign) => ({ w: p.cells[0]?.length ?? 0, d: p.cells.length })
  const clear = (id: string, x: number, z: number) => { const { w, d } = size(byId.get(id)!); return ![...at].some(([k, o]) => { const t = size(byId.get(k)!); return x < o.x + t.w + 1 && o.x < x + w + 1 && z < o.z + t.d + 1 && o.z < z + d + 1 }) }
  const lay = (from: string) => {
    const queue = [from]
    while (queue.length) {
      const id = queue.shift()!, p = byId.get(id)!, o = at.get(id)!, s = size(p)
      for (const door of p.doors) {
        const next = door.to.place
        if (!known.has(next) || at.has(next)) continue
        const there = byId.get(next)!, t = size(there), back = there.doors.find((x) => x.id === door.to.door), [ax, az] = AWAY[door.side], a = doorTiles(door)[0]!, b = back ? doorTiles(back)[0]! : { x: 0, z: 0 }
        // Just past this one on the door's side, its door in line with this one's, and slid along until it's clear of the rest.
        let x = ax > 0 ? o.x + s.w + GAP : ax < 0 ? o.x - t.w - GAP : o.x + a.x - b.x, z = az > 0 ? o.z + s.d + GAP : az < 0 ? o.z - t.d - GAP : o.z + a.z - b.z
        for (let k = 0; k < 400 && !clear(next, x, z); k++) { if (ax) z += 1; else x += 1 }
        at.set(next, { x, z })
        queue.push(next)
      }
    }
  }
  if (known.has(here)) { at.set(here, { x: 0, z: 0 }); lay(here) }
  for (const id of known) {
    if (at.has(id)) continue
    const bottom = Math.max(0, ...[...at].map(([k, o]) => o.z + size(byId.get(k)!).d))
    at.set(id, { x: 0, z: bottom + GAP }); lay(id)
  }
  const out: MappedPlace[] = [...at].map(([id, o]) => {
    const p = byId.get(id)!, grid = placeGrid({ ...p, props: [] }), { w, d } = size(p), floor: MappedPlace['floor'] = []
    for (let z = 0; z < d; z++) for (let x = 0; x < w;) {
      // Where you can walk: a house is a gap in the street.
      const open = (k: number) => grid.walkable(k, z)
      if (!open(x)) { x++; continue }
      let end = x + 1
      while (end < w && open(end)) end++
      floor.push({ x, z, w: end - x }); x = end
    }
    return { id, x: o.x, z: o.z, w, d, floor, here: id === here }
  })
  const x0 = Math.min(0, ...out.map((p) => p.x)), z0 = Math.min(0, ...out.map((p) => p.z)), x1 = Math.max(1, ...out.map((p) => p.x + p.w)), z1 = Math.max(1, ...out.map((p) => p.z + p.d))
  return { places: out, box: { x: x0, z: z0, w: x1 - x0, d: z1 - z0 } }
}

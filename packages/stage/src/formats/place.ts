// A place you walk, as data: its kit, its ground, its buildings and props, its doors, and its spots (who stands where at each
// part of the day). One tile is one metre. Pure: the types, a strict parser and the checks, so a game's rules and tests can
// read its places without three.js. The stage that draws one is `@luismlorenzana/uma-stage/place`.
import { canStep, DesignParseError, reachable, SIDES, type CellKind, type Grid, type Side, type Tile } from './design.js'
import { id, int, list, object, oneOf, rows, type Obj } from './parse.js'

/** The most a place may measure, in metres. Past this, make it two places with a door between. */
export const PLACE_MAX = { w: 64, d: 48 } as const
/** One level of height, in metres. A stairs tile climbs one. */
export const LEVEL = 0.5
export const MAX_PLACE_LEVEL = 6
export type Faces = 'left' | 'right' | 'front' | 'back'
export const FACES: readonly Faces[] = ['left', 'right', 'front', 'back']

export interface PlaceBuilding {
  id: string
  /** Its back left tile, and its size in whole 2 m modules. */
  x: number; z: number; w: number; d: number
  storeys: number
  /** Which 2 m module of its front has the door, from the left. None when it's left out. */
  door?: number
  /** The kit's own name for a way of building: `shop`, `hall`. Plain when it's left out. */
  style?: string
}
export interface PlaceProp {
  /** The kit's name for it. */
  piece: string
  /** Its middle, in metres. A tile's middle is at .5. It may stand outside the tiles, to be looked at. */
  x: number; z: number
  /** Metres above the ground there. */
  y?: number
  /** Degrees about up. */
  turn?: number
  scale?: number
  /** What it takes up, about its middle. One tile when it's left out, and `false` for something you can walk over or under. */
  solid?: false | { w: number; d: number }
}
export interface PlaceDoor {
  id: string
  x: number; z: number
  /** Tiles across, to the right (n, s) or toward the front (e, w). */
  wide?: number
  /** Which way you go through it. */
  side: Side
  to: { place: string; door: string }
}
export interface PlaceSpot {
  id: string
  x: number; z: number
  faces?: Faces
  /** The parts of the day somebody may stand here. Every part when it's left out. */
  parts?: string[]
  /** Whose spot it is, by id: they get it first. */
  for?: string[]
}
export interface PlaceDesign {
  id: string
  /** The one kit it's built from. Nothing else is loaded for it. */
  kit: string
  /** The biome it stands in: its kit is asked for in that biome's colours, as `drawnKit(theme, { biome })` draws them. The kit's own
   * when it's left out. */
  biome?: string
  /** One string a row, from the back to the front, one character a metre: a letter from `ground`, `#` a wall, `_` nothing at
   * all, and `N` `E` `S` `W` stairs climbing that way. */
  cells: string[]
  /** One digit a tile, in levels. All zero when it's left out. A stairs tile's level is its foot. */
  heights?: string[]
  /** What each letter is: one of the kit's floors, and whether it stops you (water does). */
  ground: Record<string, { floor: string; blocks?: true }>
  /** The floor that carries on past the edge. Left out, it's indoors: nothing past the edge, and walls near you are cut low. */
  around?: string
  buildings: PlaceBuilding[]
  props: PlaceProp[]
  doors: PlaceDoor[]
  spots: PlaceSpot[]
  /** Where you stand when you didn't come by a door. */
  start: { x: number; z: number; faces?: Faces }
  /** A light by name for a part of the day. A part that isn't here uses the light of its own name, or else `day` or `indoor`. */
  light?: Record<string, string>
}

const STAIRS: Readonly<Record<string, CellKind>> = { N: 'stairs-n', E: 'stairs-e', S: 'stairs-s', W: 'stairs-w' }
export const tileKey = (x: number, z: number): string => `${x},${z}`

/** The tiles a prop takes up: those whose middle is inside it. */
export function solidTiles(p: PlaceProp): Tile[] {
  if (p.solid === false) return []
  const { w, d } = p.solid ?? { w: 1, d: 1 }, out: Tile[] = [], e = 1e-6
  for (let z = Math.ceil(p.z - d / 2 - 0.5 - e); z + 0.5 <= p.z + d / 2 + e; z++) for (let x = Math.ceil(p.x - w / 2 - 0.5 - e); x + 0.5 <= p.x + w / 2 + e; x++) out.push({ x, z })
  // Something thinner than a tile still stands on one.
  return out.length ? out : [{ x: Math.floor(p.x), z: Math.floor(p.z) }]
}
export const doorTiles = (d: Pick<PlaceDoor, 'x' | 'z' | 'wide' | 'side'>): Tile[] =>
  Array.from({ length: d.wide ?? 1 }, (_, i) => (d.side === 'n' || d.side === 's' ? { x: d.x + i, z: d.z } : { x: d.x, z: d.z + i }))

/** What you can walk on: the ground and stairs, less the buildings and whatever's solid. `taken` closes more (the people in it). */
export function placeGrid(design: Pick<PlaceDesign, 'cells' | 'heights' | 'ground' | 'buildings' | 'props'>, taken: Iterable<Tile> = []): Grid {
  const d = design.cells.length, w = design.cells[0]?.length ?? 0, closed = new Set<string>()
  for (const b of design.buildings) for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) closed.add(tileKey(x, z))
  for (const p of design.props) for (const t of solidTiles(p)) closed.add(tileKey(t.x, t.z))
  for (const t of taken) closed.add(tileKey(t.x, t.z))
  const inside = (x: number, z: number) => x >= 0 && z >= 0 && x < w && z < d
  const kind = (x: number, z: number): CellKind => {
    if (!inside(x, z)) return 'void'
    const c = design.cells[z]![x]!
    return STAIRS[c] ?? (c === '#' ? 'wall' : c === '_' || !design.ground[c] || design.ground[c].blocks ? 'void' : 'floor')
  }
  return {
    w, d, kind,
    level: (x, z) => (inside(x, z) && design.heights ? Number(design.heights[z]![x]) || 0 : 0),
    walkable: (x, z) => { const k = kind(x, z); return k !== 'wall' && k !== 'void' && !closed.has(tileKey(x, z)) },
  }
}

/** Where people stand at this part of the day. Whoever has a spot asked for or kept for them gets it, and everybody else the same
 * one each time. `left` is who there was no room for. */
export function seatPeople(design: Pick<PlaceDesign, 'spots'>, part: string, people: readonly { id: string; spot?: string }[]): { seated: Map<string, PlaceSpot>; left: string[] } {
  const free = design.spots.filter((s) => !s.parts || s.parts.includes(part)), seated = new Map<string, PlaceSpot>()
  const take = (who: string, at: number) => { if (at >= 0) seated.set(who, free.splice(at, 1)[0]!) }
  const order = [...people].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  for (const p of order) if (p.spot) take(p.id, free.findIndex((s) => s.id === p.spot))
  for (const p of order) if (!seated.has(p.id)) take(p.id, free.findIndex((s) => s.for?.includes(p.id)))
  for (const p of order) {
    if (seated.has(p.id)) continue
    const open = free.filter((s) => !s.for)
    if (open.length) take(p.id, free.indexOf(open[hash(p.id) % open.length]!))
  }
  return { seated, left: people.filter((p) => !seated.has(p.id)).map((p) => p.id) }
}
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0
  return h
}

const num = (v: unknown, path: string, min: number, max: number): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new DesignParseError(path, `expected a number ${min}–${max}`)
  return v
}
const maybe = <K extends string, T>(o: Obj, key: K, read: (v: unknown) => T): { [k in K]?: T } => (o[key] === undefined ? {} : { [key]: read(o[key]) } as { [k in K]?: T })
const unique = (all: readonly { id: string }[], path: string): void => {
  const seen = new Set<string>()
  all.forEach((x, i) => { if (seen.has(x.id)) throw new DesignParseError(`${path}[${i}].id`, `${x.id} is used twice`); seen.add(x.id) })
}

/** A place from its JSON. Throws a `DesignParseError` that says where it's wrong: a spot in a wall, a door nobody can reach. */
export function parsePlace(value: unknown): PlaceDesign {
  const o = object(value, 'place', ['id', 'kit', 'cells', 'ground', 'buildings', 'props', 'doors', 'spots', 'start'], ['biome', 'heights', 'around', 'light'])
  const cells = rows(o.cells, 'place.cells', PLACE_MAX, /^[a-z#_NESW]+$/), w = cells[0]!.length, d = cells.length
  const heights = o.heights === undefined ? undefined : rows(o.heights, 'place.heights', PLACE_MAX, new RegExp(`^[0-${MAX_PLACE_LEVEL}]+$`))
  if (heights && (heights.length !== d || heights[0]!.length !== w)) throw new DesignParseError('place.heights', 'expected the shape of cells')
  if (typeof o.ground !== 'object' || o.ground === null || Array.isArray(o.ground)) throw new DesignParseError('place.ground', 'expected an object')
  const ground = Object.fromEntries(Object.entries(o.ground).map(([key, v]) => {
    if (!/^[a-z]$/.test(key)) throw new DesignParseError(`place.ground.${key}`, 'expected one small letter')
    const g = object(v, `place.ground.${key}`, ['floor'], ['blocks'])
    return [key, { floor: id(g.floor, `place.ground.${key}.floor`), ...(g.blocks === true && { blocks: true as const }) }]
  }))
  cells.forEach((row, z) => { for (const [x, c] of [...row].entries()) if (/[a-z]/.test(c) && !ground[c]) throw new DesignParseError(`place.cells[${z}][${x}]`, `${c} isn't in ground`) })
  const tile = (b: Obj, p: string): Tile => ({ x: int(b.x, `${p}.x`, 0, w - 1), z: int(b.z, `${p}.z`, 0, d - 1) })
  const even = (v: unknown, p: string): number => { const n = int(v, p, 2, 24); if (n % 2) throw new DesignParseError(p, 'expected whole 2 m modules'); return n }
  const buildings = list(o.buildings, 'place.buildings', 40, (v, p): PlaceBuilding => {
    const b = object(v, p, ['id', 'x', 'z', 'w', 'd', 'storeys'], ['door', 'style'])
    // A building may stand past the edge, to be looked at.
    const size = { w: even(b.w, `${p}.w`), d: even(b.d, `${p}.d`) }
    return { id: id(b.id, `${p}.id`), x: int(b.x, `${p}.x`, -40, w + 40), z: int(b.z, `${p}.z`, -40, d + 40), ...size, storeys: int(b.storeys, `${p}.storeys`, 1, 6),
      ...maybe(b, 'door', (x) => int(x, `${p}.door`, 0, size.w / 2 - 1)), ...maybe(b, 'style', (x) => id(x, `${p}.style`)) }
  })
  const props = list(o.props, 'place.props', 400, (v, p): PlaceProp => {
    const b = object(v, p, ['piece', 'x', 'z'], ['y', 'turn', 'scale', 'solid'])
    // A look pack's pieces keep the names of their files, so a piece may have capitals and underscores.
    if (typeof b.piece !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(b.piece)) throw new DesignParseError(`${p}.piece`, 'expected a piece’s name')
    return { piece: b.piece, x: num(b.x, `${p}.x`, -40, w + 40), z: num(b.z, `${p}.z`, -40, d + 40), ...maybe(b, 'y', (x) => num(x, `${p}.y`, -5, 20)),
      ...maybe(b, 'turn', (x) => num(x, `${p}.turn`, -360, 360)), ...maybe(b, 'scale', (x) => num(x, `${p}.scale`, 0.1, 5)),
      ...maybe(b, 'solid', (x) => { if (x === false) return false as const; const s = object(x, `${p}.solid`, ['w', 'd']); return { w: num(s.w, `${p}.solid.w`, 0.1, 24), d: num(s.d, `${p}.solid.d`, 0.1, 24) } }) }
  })
  const doors = list(o.doors, 'place.doors', 24, (v, p): PlaceDoor => {
    const b = object(v, p, ['id', 'x', 'z', 'side', 'to'], ['wide']), to = object(b.to, `${p}.to`, ['place', 'door'])
    return { id: id(b.id, `${p}.id`), ...tile(b, p), side: oneOf(b.side, `${p}.side`, SIDES), to: { place: id(to.place, `${p}.to.place`), door: id(to.door, `${p}.to.door`) }, ...maybe(b, 'wide', (x) => int(x, `${p}.wide`, 1, 8)) }
  })
  const spots = list(o.spots, 'place.spots', 60, (v, p): PlaceSpot => {
    const b = object(v, p, ['id', 'x', 'z'], ['faces', 'parts', 'for'])
    return { id: id(b.id, `${p}.id`), ...tile(b, p), ...maybe(b, 'faces', (x) => oneOf(x, `${p}.faces`, FACES)), ...maybe(b, 'parts', (x) => list(x, `${p}.parts`, 8, id)),
      ...maybe(b, 'for', (x) => list(x, `${p}.for`, 20, (who, at) => { if (typeof who !== 'string' || !who || who.length > 80) throw new DesignParseError(at, 'expected somebody’s id'); return who })) }
  })
  const s = object(o.start, 'place.start', ['x', 'z'], ['faces']), start = { ...tile(s, 'place.start'), ...maybe(s, 'faces', (x) => oneOf(x, 'place.start.faces', FACES)) }
  unique(buildings, 'place.buildings'); unique(doors, 'place.doors'); unique(spots, 'place.spots')
  const light = o.light === undefined ? undefined : Object.fromEntries(Object.entries(object(o.light, 'place.light', [], Object.keys(o.light ?? {}))).map(([part, name]) => [id(part, 'place.light'), id(name, `place.light.${part}`)]))
  const place: PlaceDesign = { id: id(o.id, 'place.id'), kit: id(o.kit, 'place.kit'), ...maybe(o, 'biome', (x) => id(x, 'place.biome')), cells, ...(heights && { heights }), ground, ...maybe(o, 'around', (x) => id(x, 'place.around')), buildings, props, doors, spots, start, ...(light && { light }) }
  const wrong = unreachable(place)
  if (wrong) throw new DesignParseError(wrong.path, wrong.why)
  return place
}

/** The first thing nobody could walk to, with nobody standing about. */
function unreachable(p: PlaceDesign): { path: string; why: string } | undefined {
  const grid = placeGrid(p), at = (t: Tile) => tileKey(t.x, t.z)
  for (let z = 0; z < grid.d; z++) for (let x = 0; x < grid.w; x++) {
    const k = grid.kind(x, z)
    if (k.startsWith('stairs-') && grid.walkable(x, z) && !canStep(grid, { x, z }, k.slice(7) as Side)) return { path: `place.cells[${z}][${x}]`, why: 'stairs must climb to a tile one level up' }
  }
  if (!grid.walkable(p.start.x, p.start.z)) return { path: 'place.start', why: 'nobody can stand there' }
  const seen = reachable(grid, p.start)
  for (const [i, door] of p.doors.entries()) for (const t of doorTiles(door)) if (!seen.has(at(t))) return { path: `place.doors[${i}]`, why: `${door.id} can't be reached from the start` }
  const doorways = new Set(p.doors.flatMap((d) => doorTiles(d).map(at))), taken = new Set<string>()
  for (const [i, s] of p.spots.entries()) {
    if (!seen.has(at(s))) return { path: `place.spots[${i}]`, why: `${s.id} can't be reached from the start` }
    if (doorways.has(at(s))) return { path: `place.spots[${i}]`, why: `${s.id} stands in a doorway` }
    if (taken.has(at(s))) return { path: `place.spots[${i}]`, why: `${s.id} is on another spot` }
    taken.add(at(s))
  }
  // With somebody on every spot, you can still get to every door.
  const full = placeGrid(p, p.spots), open = reachable(full, p.start)
  const shut = p.doors.findIndex((door) => !doorTiles(door).some((t) => open.has(at(t))))
  return taken.has(at(p.start)) ? { path: 'place.start', why: 'it’s somebody’s spot' } : shut >= 0 ? { path: `place.doors[${shut}]`, why: `${p.doors[shut]!.id} is shut off when everybody's here` } : undefined
}

/** What's wrong between places: a door to nowhere, a door that doesn't come back. For a game's own tests. */
export function placesProblems(places: readonly PlaceDesign[]): string[] {
  const all = new Map(places.map((p) => [p.id, p])), out: string[] = []
  if (all.size !== places.length) out.push('two places have the same id')
  for (const p of places) for (const d of p.doors) {
    const there = all.get(d.to.place), back = there?.doors.find((x) => x.id === d.to.door)
    if (!there) out.push(`${p.id}/${d.id} leads to ${d.to.place}, which isn't there`)
    else if (!back) out.push(`${p.id}/${d.id} leads to ${d.to.place}/${d.to.door}, which isn't a door`)
    else if (back.to.place !== p.id) out.push(`${p.id}/${d.id} leads to ${there.id}/${back.id}, which leads somewhere else`)
  }
  return out
}

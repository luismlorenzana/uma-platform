// A place's data and its kit, as something to look at: the ground, the steps, the walls, the buildings and the props, merged so
// each thing it's made of is drawn once.
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type Object3D } from 'three'
import { LEVEL, placeGrid, solidTiles, tileKey, type PlaceDesign } from '../formats/index.js'
import { batchStatic } from '../look/batch.js'
import { disposeTree } from '../look/dispose.js'
import { scatter } from '../look/props.js'
import { quads, WALL_HEIGHT, type Lamp, type PlaceKit } from './kit.js'
import { seeThroughDepth } from './seeThrough.js'
import { groundAt } from './walk.js'

export interface PlacedLamp extends Lamp { at: Vector3 }
export interface BuiltPlace {
  root: Group
  lamps: PlacedLamp[]
  /** What can be left out on a slow phone: the grass. */
  extras: Object3D[]
  /** Meshes it's drawn as. */
  meshes: number
  dispose(): void
}
/** How far the ground carries on past the edge, in metres. */
const BEYOND = 70
/** A wall with somewhere to walk this close behind it is cut low, so it never hides anybody. */
const BEHIND = 4
const LOW = 0.35

export function buildPlace(design: PlaceDesign, kit: PlaceKit): BuiltPlace {
  const root = new Group(), grid = placeGrid(design), { w, d } = grid, lamps: PlacedLamp[] = [], extras: Object3D[] = [], depth = seeThroughDepth()
  const rowOf = (x: number, z: number) => design.cells[z]?.[x] ?? '_', high = (x: number, z: number) => grid.level(x, z) * LEVEL
  const lay = (faces: Parameters<typeof quads>[0], material: MeshStandardMaterial, casts: boolean) => {
    if (!faces.length) return
    const m = new Mesh(quads(faces), material)
    m.castShadow = casts; m.receiveShadow = true
    root.add(m)
  }

  // The ground: runs of one floor at one height, a floor's texture every two metres.
  type Faces = Parameters<typeof quads>[0][number][]
  const floors = new Map<string, Faces>(), onto = (floor: string) => floors.get(floor) ?? floors.set(floor, []).get(floor)!
  const flat = (x0: number, x1: number, z: number, y: number, uy = y, ey = y): Faces[number] => ({ at: [[x0, y, z + 1], [x1, ey, z + 1], [x1, ey, z], [x0, uy, z]], uv: [x0 / 2, -(z + 1) / 2, x1 / 2, -z / 2] })
  const floorAt = (x: number, z: number): string | undefined => { const c = rowOf(x, z); return design.ground[c]?.floor ?? (/[NESW#]/.test(c) ? floorBeside(x, z) : undefined) }
  const floorBeside = (x: number, z: number): string | undefined => [[0, 1], [1, 0], [-1, 0], [0, -1], [0, 2]].map(([dx, dz]) => design.ground[rowOf(x + dx!, z + dz!)]?.floor).find(Boolean) ?? Object.values(design.ground)[0]?.floor
  for (let z = 0; z < d; z++) for (let x = 0; x < w;) {
    const floor = floorAt(x, z), kind = grid.kind(x, z), y = high(x, z)
    if (!floor || kind.startsWith('stairs')) { x++; continue }
    let end = x + 1
    while (end < w && floorAt(end, z) === floor && high(end, z) === y && !grid.kind(end, z).startsWith('stairs')) end++
    // Water lies a little lower than its bank.
    onto(floor).push(flat(x, end, z, y - (design.ground[rowOf(x, z)]?.blocks ? 0.14 : 0)))
    x = end
  }

  // The sides of anything raised, and the steps up to it.
  const edges: Faces = [], drop = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number) => { if (y1 > y0) edges.push({ at: [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], uv: [0, 0, 1, y1 - y0] }) }
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const kind = grid.kind(x, z), y = high(x, z)
    if (kind.startsWith('stairs')) {
      // Three steps, going up the way the letter says.
      const floor = floorAt(x, z) ?? '', n = 3, tread = LEVEL / n
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, top = y + tread * (i + 1), [x0, x1, z0, z1] = kind === 'stairs-n' ? [x, x + 1, z + 1 - b, z + 1 - a] : kind === 'stairs-s' ? [x, x + 1, z + a, z + b] : kind === 'stairs-e' ? [x + a, x + b, z, z + 1] : [x + 1 - b, x + 1 - a, z, z + 1]
        onto(floor).push({ at: [[x0!, top, z1!], [x1!, top, z1!], [x1!, top, z0!], [x0!, top, z0!]], uv: [x0! / 2, -z1! / 2, x1! / 2, -z0! / 2] })
        drop(x0!, z1!, x1!, z1!, y, top); drop(x1!, z1!, x1!, z0!, y, top); drop(x0!, z0!, x0!, z1!, y, top)
      }
      continue
    }
    if (y > 0) { drop(x, z + 1, x + 1, z + 1, high(x, z + 1), y); drop(x + 1, z + 1, x + 1, z, high(x + 1, z), y); drop(x, z, x, z + 1, high(x - 1, z), y) }
  }

  // Indoors' walls: full height at the back and the sides, and low wherever one would stand in front of somebody.
  const walls: Faces = [], caps: Faces = []
  const tall = (x: number, z: number): number => { for (let back = 1; back <= BEHIND; back++) if (grid.kind(x, z - back) !== 'void' && grid.kind(x, z - back) !== 'wall') return LOW; return WALL_HEIGHT }
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    if (rowOf(x, z) !== '#') continue
    const y = high(x, z), top = y + tall(x, z), v = (top - y) / WALL_HEIGHT, here = (xx: number, zz: number) => (rowOf(xx, zz) === '#' ? high(xx, zz) + tall(xx, zz) : -1)
    const face = (ax: number, az: number, bx: number, bz: number, beside: number, u: number) => { if (beside < top) walls.push({ at: [[ax, y, az], [bx, y, bz], [bx, top, bz], [ax, top, az]], uv: [u / 2, 0, (u + 1) / 2, v] }) }
    face(x, z + 1, x + 1, z + 1, here(x, z + 1), x); face(x + 1, z + 1, x + 1, z, here(x + 1, z), z); face(x, z, x, z + 1, here(x - 1, z), z)
    caps.push({ at: [[x, top, z + 1], [x + 1, top, z + 1], [x + 1, top, z], [x, top, z]], uv: [0, 0, 1, 1] })
  }
  for (const [floor, faces] of floors) lay(faces, kit.floor(floor), false)
  lay([...edges, ...caps], kit.wall('edge'), true)
  lay(walls, kit.wall('wall'), true)

  if (design.around) {
    const past = new PlaneGeometry(w + BEYOND * 2, d + BEYOND * 2), uv = past.getAttribute('uv'), pos = past.getAttribute('position')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2)
    const m = new Mesh(past, kit.floor(design.around))
    m.rotation.x = -Math.PI / 2
    m.position.set(w / 2, -0.16, d / 2)
    m.receiveShadow = true
    root.add(m)
  }

  const still = new Group()
  for (const b of design.buildings) { const o = kit.building(b); o.position.set(b.x + b.w / 2, high(Math.max(0, Math.min(w - 1, b.x)), Math.max(0, Math.min(d - 1, b.z))), b.z + b.d / 2); still.add(o) }
  for (const p of design.props) {
    const o = kit.piece(p.piece)
    o.position.set(p.x, groundAt(grid, p) + (p.y ?? 0), p.z)
    o.rotation.y = ((p.turn ?? 0) * Math.PI) / 180
    o.scale.multiplyScalar(p.scale ?? 1)
    still.add(o)
  }
  still.updateMatrixWorld(true)
  still.traverse((o) => { const lamp = o.userData.lamp as Lamp | undefined
    // A little over the lamp, so it lights the table and not one spot of it.
    if (lamp) lamps.push({ ...lamp, at: o.getWorldPosition(new Vector3()).add(new Vector3(0, 0.45, 0.1)) }) })
  root.add(still)
  batchStatic(root)

  // Grass where the floor is grass, in the place and just past its edge.
  const green = (x: number, z: number) => { const tx = Math.floor(x + w / 2), tz = Math.floor(z + d / 2), inside = tx >= 0 && tz >= 0 && tx < w && tz < d; return inside ? floorAt(tx, tz) === 'grass' && !grid.level(tx, tz) && !shut.has(tileKey(tx, tz)) : design.around === 'grass' }
  const shut = new Set(design.props.flatMap((p) => solidTiles(p).map((t) => tileKey(t.x, t.z))))
  // None under snow, and in the kit's own colours for a biome or a season.
  if (kit.tufts !== null && (design.around === 'grass' || Object.values(design.ground).some((g) => g.floor === 'grass'))) {
    const area = { w: w + 24, d: d + 20 }, thick = Math.min(1, (area.w * area.d) / 2400), tufts = scatter(area, (x, z) => !green(x, z), [420, 420, 260, 120].map((n) => Math.round(n * thick)), kit.tufts)
    tufts.position.set(w / 2, 0, d / 2)
    root.add(tufts); extras.push(tufts)
  }

  let meshes = 0
  root.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; meshes++; if (!Array.isArray(m.material) && m.material.customProgramCacheKey().includes('see-through')) m.userData.lookDepth = depth })
  return { root, lamps, extras, meshes, dispose() { disposeTree(root); depth.dispose() } }
}

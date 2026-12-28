import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type Camera, type Object3D, type PointLight } from 'three'
import { embers, shafts, stepEmbers, WIND } from './atmos.js'
import { batchStatic } from './batch.js'
import { disposeTree } from './dispose.js'
import { disposeFigure, lookFigure, stepFigure, type CastSpot, type LookSprite } from './figures.js'
import type { LookKit } from './kit.js'
import { placeKit, placeProps, type Outdoors } from './design.js'
import {
  banner, box, brazier, breakTiling, bunting, cylinder, drift, pixelGround, pixelTex, PLANKS, SACK, scatter, solid, STAVES, stepDrift, stepFire, STONES, TILES,
} from './props.js'
import type { LookScene } from './scene.js'

export const STOREY = 3.12
/** The kit's roofs squashed to this share of their height: the references' roofs are gentler (milestone 1's review). */
export const ROOF_PITCH = 0.72
type Side = 'front' | 'back' | 'left' | 'right'

export interface HouseSpec { x: number; z: number; w: number; d: number; storeys: number; ground: 'UnevenBrick' | 'Plaster'; upper: 'Plaster' | 'UnevenBrick'; turn?: number; door?: number; chimney?: boolean }

/** A house on the kit's 2 m grid, its front facing +z before `turn`: walls per storey with windows, shutters and a door,
 * corners, floors, a tiled roof and its gables. */
export function house(kit: LookKit, o: HouseSpec): Group {
  const g = new Group()
  const wall = (s: number, side: Side, i: number, count: number) => {
    const kind = s === 0 ? o.ground : o.upper
    const front = side === 'front'
    if (s === 0 && front && i === (o.door ?? Math.floor(count / 2))) return `Wall_${kind}_Door_Round`
    const window = (i + s) % 2 === 0
    if (kind === 'Plaster' && !window && s > 0) return 'Wall_Plaster_WoodGrid'
    return window || front ? `Wall_${kind}_Window_Wide_Flat` : `Wall_${kind}_Straight`
  }
  const sides: [Side, boolean, number, number, number][] = [
    ['front', true, o.w / 2, o.d / 2, 0], ['back', true, o.w / 2, -o.d / 2, Math.PI], ['left', false, o.d / 2, -o.w / 2, -Math.PI / 2], ['right', false, o.d / 2, o.w / 2, Math.PI / 2],
  ]
  for (let s = 0; s < o.storeys; s++) {
    const y = s * STOREY
    for (const [side, alongX, count, fixed, turn] of sides) {
      for (let i = 0; i < count; i++) {
        const along = -count + 1 + 2 * i
        const [px, pz] = alongX ? [side === 'back' ? -along : along, fixed] : [fixed, side === 'left' ? along : -along]
        const name = wall(s, side, i, count)
        g.add(kit.piece(name, px, y, pz, turn))
        // The kit's walls are frames: the window and the door are pieces of their own, set into them.
        if (name.includes('Window_Wide_Flat')) {
          g.add(kit.piece('Window_Wide_Flat1', px, y, pz, turn))
          if ((i + s + (side === 'front' ? 0 : 1)) % 3 === 0) g.add(kit.piece('WindowShutters_Wide_Flat_Open', px, y, pz, turn))
        }
        if (name.includes('Door_Round')) g.add(kit.piece('Door_1_Round', px - 0.53 * Math.cos(turn), y, pz + 0.53 * Math.sin(turn), turn))
      }
    }
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      g.add(kit.piece(s === 0 && o.ground === 'UnevenBrick' ? 'Corner_Exterior_Brick' : 'Corner_Exterior_Wood', (cx * o.w) / 2, y, (cz * o.d) / 2, 0))
    }
  }
  // Floors between storeys and under the roof, so no window shows sky through the house.
  for (let s = 1; s <= o.storeys; s++) for (let fx = -o.w / 2 + 1; fx < o.w / 2; fx += 2) for (let fz = -o.d / 2 + 1; fz < o.d / 2; fz += 2) g.add(kit.piece('Floor_WoodDark', fx, s * STOREY - 0.02, fz))
  const top = o.storeys * STOREY
  const low = (p: Object3D) => { p.scale.y = ROOF_PITCH; return p }
  g.add(low(kit.piece(`Roof_RoundTiles_${o.w}x${o.d}`, 0, top, 0, 0)))
  g.add(low(kit.piece(`Roof_Front_Brick${o.w}`, 0, top, o.d / 2, 0)))
  g.add(low(kit.piece(`Roof_Front_Brick${o.w}`, 0, top, -o.d / 2, Math.PI)))
  if (o.chimney) g.add(kit.piece('Prop_Chimney', o.w / 4, top + 0.8 * ROOF_PITCH, -o.d / 4, 0))
  g.position.set(o.x, 0, o.z)
  g.rotation.y = o.turn ?? 0
  return g
}

/** A market stall: posts, a counter, a striped awning and crates of produce. */
function stall(kit: LookKit, x: number, z: number): Group {
  const g = new Group()
  const wood = new MeshStandardMaterial({ map: PLANKS(false), roughness: 0.9 })
  for (const [px, pz] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]] as const) g.add(solid(box(0.14, 2.3, 0.14), wood, px, 1.15, pz))
  g.add(solid(box(2.8, 0.9, 1.2), wood, 0, 0.45, 0))
  const stripes = pixelTex((cx) => { for (let i = 0; i < 16; i++) { cx.fillStyle = i % 4 < 2 ? '#b8282e' : '#efe2c8'; cx.fillRect(i, 0, 1, 4) } }, 16, 4)
  const cloth = new MeshStandardMaterial({ map: stripes, roughness: 0.95, side: DoubleSide })
  const awning = new Mesh(new PlaneGeometry(3.2, 1.9), cloth)
  awning.position.set(0, 2.35, 0)
  awning.rotation.x = -Math.PI / 2 + 0.28
  awning.castShadow = true
  g.add(awning)
  const fruit = ['#c8322a', '#e8a22a', '#7ab83a', '#d84a6a'].map((color) => new MeshStandardMaterial({ color, roughness: 0.6 }))
  const berry = box(0.12, 0.12, 0.12)
  for (let i = 0; i < 3; i++) {
    g.add(kit.piece('Prop_Crate', -0.85 + i * 0.85, 0.9, 0, 0, 0.38))
    for (let k = 0; k < 7; k++) {
      g.add(solid(berry, fruit[(i + k) % fruit.length]!, -0.85 + i * 0.85 + ((k % 3) - 1) * 0.12, 1.32 + Math.floor(k / 3) * 0.06, ((k % 2) - 0.5) * 0.14))
    }
  }
  g.position.set(x, 0, z)
  return g
}

/** Barrels, sacks, a well, benches and lamp posts. */
function dressing(): Mesh[] {
  const out: Mesh[] = []
  const staves = new MeshStandardMaterial({ map: STAVES(), roughness: 0.85 }), sack = new MeshStandardMaterial({ map: SACK(), roughness: 1 })
  const wood = new MeshStandardMaterial({ map: PLANKS(false), roughness: 0.9 }), iron = new MeshStandardMaterial({ color: '#25231f', roughness: 0.5, metalness: 0.5 })
  for (const [x, z] of [[-6.6, -2.4], [-7.2, -1.7], [6.6, -5.3], [7.1, -4.6], [-1.6, -6.7]] as const) out.push(solid(cylinder(0.32, 0.27, 0.8), staves, x, 0.4, z))
  for (const [x, z] of [[-3.3, -3.7], [-3.0, -4.1], [4.6, 0.4]] as const) out.push(solid(cylinder(0.22, 0.28, 0.5, 7), sack, x, 0.25, z))
  // A well: a fieldstone ring, water, posts and a little tiled roof.
  const stone = new MeshStandardMaterial({ map: STONES(), roughness: 0.95, side: DoubleSide })
  stone.map!.repeat.set(4, 1)
  out.push(solid(new CylinderGeometry(0.8, 0.85, 0.75, 14, 1, true), stone, -1.8, 0.37, -1.6))
  out.push(solid(cylinder(0.62, 0.62, 0.05, 14), new MeshStandardMaterial({ color: '#2a4a5a', roughness: 0.15, metalness: 0.2 }), -1.8, 0.62, -1.6))
  for (const dx of [-0.7, 0.7]) out.push(solid(box(0.1, 1.9, 0.1), wood, -1.8 + dx, 0.95, -1.6))
  const tiles = new MeshStandardMaterial({ map: TILES(), roughness: 0.85 })
  tiles.map!.repeat.set(3, 2)
  const roof = solid(cylinder(0, 1.05, 0.6, 4), tiles, -1.8, 2.15, -1.6, Math.PI / 4)
  out.push(roof)
  for (const [x, z, r] of [[-5.6, 4.6, 0], [5.4, -6.2, 0], [7.4, 0.4, Math.PI / 2]] as const) {
    out.push(solid(box(1.8, 0.1, 0.5), wood, x, 0.48, z, r))
    for (const dx of [-0.75, 0.75]) out.push(solid(box(0.1, 0.48, 0.45), wood, x + Math.cos(r) * dx, 0.24, z - Math.sin(r) * dx, r))
  }
  for (const [x, z] of [[-7.4, -5.6], [7.4, -5.6], [-7.4, 5.4], [7.4, 5.4]] as const) {
    out.push(solid(cylinder(0.06, 0.08, 3.2, 6), iron, x, 1.6, z))
    // By day the lanterns are unlit glass, a little warm.
    const lantern = solid(box(0.32, 0.42, 0.32), new MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb84a', emissiveIntensity: 0.25 }), x, 3.25, z)
    lantern.castShadow = false
    out.push(lantern)
  }
  return out
}

export function buildOutdoors(design: Outdoors, kit: LookKit, cast: readonly { sprite: LookSprite; spot: CastSpot }[], spritePixels: number | null): LookScene {
  const root = new Group()
  const lights: PointLight[] = []
  // Olive greens from the references (ref-01, ref-04); one large texture repeating only every 48 m.
  const grassTex = pixelGround(['#2e3a17', '#3b4a1e', '#4c5d24', '#5d6f2b', '#70822f', '#86953a', '#9ca64a'], 1024)
  grassTex.repeat.set(72 / 48, 72 / 48)
  const grass = new MeshStandardMaterial({ map: grassTex, roughness: 1 })
  breakTiling(grass)
  const ground = new Mesh(new PlaneGeometry(72, 72), grass)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  root.add(ground)
  placeKit(root, kit, design)
  for (const h of design.houses) root.add(house(kit, h))
  for (const [name, x, z, turn, scale] of design.pieces) root.add(kit.piece(name, x, 0, z, turn, scale))
  const grove = design.grove
  for (let i = 0; i < grove.count; i++) {
    const x = grove.x + i * grove.stride + Math.sin(i * 7.1) * 1.2, z = grove.z - (i % 3) * 3.5 - Math.abs(Math.sin(i * 3.3)) * 3
    root.add(kit.piece(i % 4 === 0 ? 'CommonTree_2' : `Pine_${(i % 5) + 1}`, x, 0, z, i * 0.7, 1.15 + (i % 3) * 0.12))
  }
  for (const [x, z] of design.stalls) root.add(stall(kit, x, z))
  placeProps(root, kit, design)
  if (design.market) root.add(...dressing())
  const lines = design.bunting.map(([start, end]) => bunting(new Vector3(...start), new Vector3(...end)))
  for (const item of lines) root.add(item)
  const banners = design.banners.map(([x, y, z, cloth, trim]) => banner(x, y, z, cloth, trim))
  for (const item of banners) root.add(item)
  const braziers = design.braziers.map(([x, z]) => brazier(x, z, lights))
  for (const item of braziers) root.add(item)
  const flames: Object3D[] = []
  for (const b of braziers) b.traverse((o) => { if (o.userData.flame) flames.push(o) })
  const fire = braziers.length ? embers(braziers.map((b) => new Vector3(b.position.x, 1.7, b.position.z))) : null
  if (fire) root.add(fire.points)
  const beams = shafts(new Vector3(...design.light.key.from), design.shafts)
  root.add(beams)
  const figures = cast.map(({ sprite, spot }) => lookFigure(sprite, spot, spritePixels))
  for (const item of figures) root.add(item)
  root.add(scatter({ w: 60, d: 50 }, (x, z) => design.clearings.some(([left, back, right, front]) => x > left && x < right && z > back && z < front)))
  const petals = drift(design.petals, { w: 34, h: 9, d: 26 })
  root.add(petals)
  batchStatic(root)
  return {
    id: design.id, title: design.title, root, figures, light: design.light, cameras: design.cameras,
    layers: { petals, ...(fire && { embers: fire.points }), shafts: beams },
    update(t, dt, camera: Camera) {
      WIND.value = t
      for (const f of figures) stepFigure(f, camera, dt)
      stepFire(lights, flames, t)
      if (fire) stepEmbers(fire, t, dt)
      stepDrift(petals, t, dt)
      for (const line of lines) for (const m of line.children) m.rotation.x = 0.25 * Math.sin(t * 2.2 + (m.userData.flutter as number) * 0.9)
      for (const b of banners) { const cloth = b.children[1]!, k = cloth.userData.flutter as number; cloth.rotation.x = 0.06 * Math.sin(t * 1.3 + k); cloth.rotation.z = 0.03 * Math.sin(t * 0.9 + 1.7 * k) }
    },
    dispose() { for (const f of figures) disposeFigure(f); disposeTree(root) },
  }
}

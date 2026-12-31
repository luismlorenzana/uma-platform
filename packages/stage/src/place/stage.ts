// The stage for a place you walk: it builds the place from its data, puts everybody on their spots, takes you where you tap,
// around whatever's in the way, keeps the camera on you, and lights it for the part of the day and the season, with the weather
// falling about you. One zoom, the same everywhere.
import { Group, PointLight, Raycaster, Vector2, Vector3 } from 'three'
import { doorTiles, LEVEL, placeGrid, seatPeople, type Faces, type Grid, type PlaceDesign, type PlaceDoor, type PlaceSpot, type Side, type Tile } from '../formats/index.js'
import { RIM, WIND } from '../look/atmos.js'
import type { CameraPreset } from '../look/scene.js'
import { SceneStage, type TierName } from '../look/sceneStage.js'
import { FramePacer, SAVER_FPS } from '../stage/frames.js'
import { overBudget, TierKeeper } from './budget.js'
import { buildPlace, type BuiltPlace } from './build.js'
import { cardFigure, type PlaceFigure } from './figure.js'
import type { PlaceKit } from './kit.js'
import { lightFor, mixLight, type PlaceLight } from './light.js'
import type { KitWorld, Season } from './palette.js'
import { SEE_AT } from './seeThrough.js'
import { facing, groundAt, middle, nearestTo, tileAt, Walk, wayBeside, wayTo, type Point } from './walk.js'
import { WeatherLayer, type PlaceWeather } from './weather.js'

/** The one view of every place: the HD-2D tilt, from far enough that you're a sixth of the screen's height. */
export const PLACE_VIEW = { elevation: 31, azimuth: 0, distance: 24, fov: 26 } as const
/** Lights that are really lit at once: the ones nearest you. */
const LIVE_LAMPS = 4
const LOOK_UP = 0.9

export interface PlacePerson {
  id: string
  /** The spot she's asked for, when something says so. Otherwise she gets hers, or a free one. */
  spot?: string
}
export interface PlaceStageOptions {
  canvas: HTMLCanvasElement
  /** A kit by the name a place asks for, in the place's biome and the season. It's asked for once, and freed when a place needs another
   * or the season changes it. */
  kits: (name: string, world: KitWorld) => PlaceKit | Promise<PlaceKit>
  /** Somebody's figure, by id. Asked for only when she's here. If it fails, she's a plain card. */
  figures: (id: string) => Promise<PlaceFigure>
  /** Your own lights, by name. Outdoors, they're seen through the season and the kit's sky too. */
  lights?: Readonly<Record<string, PlaceLight>>
  /** The season outdoors: the kit's colours and the light. None when it's left out: the light is as it is. */
  season?: Season
  /** What's falling outdoors (`weatherFor` turns Life's weather into one). Clear when it's left out. */
  weather?: PlaceWeather
  /** Where to start. It drops by itself when the phone can't keep up. `medium` when it's left out. */
  tier?: TierName
  onTier?: (tier: TierName) => void
  /** 30 frames a second, and the plainest look. */
  saver?: boolean
  /** Nothing moves by itself: no sway, no wind, no weather, and no slow change of light. */
  still?: boolean
  onDoor?: (door: PlaceDoor) => void
  onTalk?: (id: string) => void
  /** After every frame, for whatever's laid over the canvas. */
  onDraw?: () => void
}
export interface Entering {
  design: PlaceDesign
  part: string
  /** You. */
  walker: string
  people: readonly PlacePerson[]
  /** The door you came by. */
  through?: string
  /** Or exactly where you were. */
  at?: Point & { faces?: Faces }
}
export interface PlaceMark { kind: 'person' | 'door'; id: string; x: number; y: number; /** On the screen, and not behind you. */ shown: boolean; /** Metres from you. */ far: number }

interface Body { id: string; figure: PlaceFigure; at: Point; faces: Faces; spot?: PlaceSpot; rests: Faces }
interface Going { walk: Walk; then: () => void; done: (there: boolean) => void }
const BACK: Readonly<Record<Side, Faces>> = { n: 'front', s: 'back', e: 'left', w: 'right' }, INTO: Readonly<Record<Side, Faces>> = { n: 'back', s: 'front', e: 'right', w: 'left' }
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)))

export class PlaceStage {
  readonly core: SceneStage
  private design: PlaceDesign | null = null
  private built: BuiltPlace | null = null
  private kit: { key: string; kit: PlaceKit } | null = null
  private season: Season | undefined
  private readonly falling = new WeatherLayer()
  private clock = 0
  private grid!: Grid
  private you: Body | null = null
  private readonly people = new Map<string, Body>()
  private readonly crowd = new Group()
  private readonly lamps = Array.from({ length: LIVE_LAMPS }, () => new PointLight('#ffffff', 0, 8, 2))
  private going: Going | null = null
  private light: PlaceLight | null = null
  private turn: { from: PlaceLight; to: PlaceLight; ms: number; at: number } | null = null
  private part = ''
  private request = 0
  private readonly eye = new Vector3()
  private readonly keeper: TierKeeper
  private readonly pacer: FramePacer
  private readonly ray = new Raycaster()
  private raf = 0
  private last = 0
  private shadows = 0
  private gone = false

  constructor(private readonly options: PlaceStageOptions) {
    this.core = new SceneStage({ canvas: options.canvas })
    this.keeper = new TierKeeper(options.saver ? 'saver' : options.tier ?? 'medium')
    this.pacer = new FramePacer(options.saver ? SAVER_FPS : null)
    Object.assign(this.core.life, { sway: !options.still, shafts: false })
    this.season = options.season
    this.falling.set(options.weather ?? 'clear')
    // Shadows are drawn when something moves, not every frame.
    this.core.renderer.shadowMap.autoUpdate = false
    this.core.scene.add(this.crowd, this.falling.root, ...this.lamps)
    this.core.useTier(this.keeper.tier)
  }

  get tier(): TierName { return this.keeper.tier }
  get walking(): boolean { return !!this.going }
  /** What's falling, and whether it can be seen falling here: not indoors, and not when nothing may move by itself. */
  get weather(): { kind: PlaceWeather; falls: boolean } { return { kind: this.falling.kind, falls: this.falling.falls } }
  /** Where you are, to keep in a save. */
  get where(): (Point & { faces: Faces }) | null { return this.you && { ...this.you.at, faces: this.you.faces } }
  /** Who's here, and who there was no spot for. */
  left: string[] = []

  /** Goes into a place. Everything it needs is there before it shows; the last one asked for wins. */
  async enter(to: Entering): Promise<boolean> {
    const mine = ++this.request, stale = () => this.gone || mine !== this.request
    this.halt()
    const { design } = to, world: KitWorld = { ...(design.biome && { biome: design.biome }), ...(this.season && { season: this.season }) }, key = kitKey(design, this.season)
    const kit = this.kit?.key === key ? this.kit.kit : await this.options.kits(design.kit, world)
    const { seated, left } = seatPeople(design, to.part, to.people.filter((p) => p.id !== to.walker)), was = new Map([...this.people, ...(this.you ? [[this.you.id, this.you] as const] : [])])
    const wanted = [to.walker, ...seated.keys()], figures = await Promise.all(wanted.map(async (id) => was.get(id)?.figure ?? await this.figure(id)))
    if (stale()) {
      // What was made for nothing: nobody else has it.
      if (kit !== this.kit?.kit) kit.dispose()
      wanted.forEach((id, i) => { if (was.get(id)?.figure !== figures[i]) figures[i]!.dispose() })
      return false
    }
    const old = this.built, oldKit = this.kit
    this.built = buildPlace(design, kit)
    this.kit = { key, kit }
    this.design = design; this.part = to.part; this.left = left
    for (const [id, body] of was) if (!wanted.includes(id)) body.figure.dispose()
    this.people.clear(); this.crowd.clear()
    seated.forEach((spot, id) => this.stand(id, figures[wanted.indexOf(id)]!, spot))
    this.grid = placeGrid(design, seated.values())
    const door = design.doors.find((d) => d.id === to.through), tile = door && doorTiles(door)[Math.floor((door.wide ?? 1) / 2)]
    const start = to.at && this.grid.walkable(...tuple(tileAt(to.at))) ? to.at : { ...middle(tile ?? design.start), faces: door ? BACK[door.side] : design.start.faces }
    this.you = { id: to.walker, figure: figures[0]!, at: { x: start.x, z: start.z }, faces: start.faces ?? 'front', rests: start.faces ?? 'front' }
    this.crowd.add(this.you.figure.root)
    this.turn = null
    this.light = this.lightOf(to.part)
    this.dress()
    const { elevation, azimuth, distance, fov } = PLACE_VIEW, camera: CameraPreset = { label: 'Place', target: [0, 0, 0], elevation, azimuth, distance, fov }
    this.core.mount({ id: design.id, title: design.id, root: this.built.root, figures: [], light: this.light, cameras: { front: camera, tactics: camera, high: camera }, layers: { petals: this.falling.root },
      update: (t) => { if (!this.options.still) WIND.value = t }, dispose: () => {} }, { camera: 'front', tier: this.keeper.tier, life: { sway: !this.options.still, shafts: false } })
    old?.dispose()
    if (oldKit && oldKit.kit !== kit) oldKit.kit.dispose()
    this.dim()
    this.follow(1)
    this.keeper.settle()
    this.shadows = 2
    return true
  }

  /** The part of the day turns while you're here: the light changes, and people come and go. */
  async setPart(part: string, people?: readonly PlacePerson[], ms = 1400): Promise<void> {
    if (!this.design || !this.you) return
    this.part = part
    this.turnTo(this.lightOf(part), ms)
    if (people) await this.setPeople(people)
  }
  /** Another season: the light turns to it, and if the kit is another in it (snow on the roofs), the place is built again around you. */
  async setSeason(season: Season | undefined, ms = 1400): Promise<void> {
    if (season === this.season) return
    this.season = season
    const { design, you } = this
    if (!design || !you) return
    if (kitKey(design, season) === this.kit?.key) { this.turnTo(this.lightOf(this.part), ms); return }
    await this.enter({ design, part: this.part, walker: you.id, people: [...this.people.values()].map((b) => ({ id: b.id, ...(b.spot && { spot: b.spot.id }) })), at: { ...you.at, faces: you.faces } })
  }
  /** What's falling now. */
  setWeather(weather: PlaceWeather): void { this.falling.set(weather, this.fallsIn(weather)); this.dress() }
  /** The light for a part of the day here: the place's, through the kit's sky and the season, when the seasons reach it. */
  private lightOf(part: string): PlaceLight {
    const kit = this.kit?.kit
    return lightFor(this.design!, part, this.options.lights, { ...(kit?.tint && { tint: kit.tint }), ...(this.season && kit?.seasons !== false && { season: this.season }) })
  }
  private turnTo(to: PlaceLight, ms: number): void {
    if (this.light && to !== this.light) this.turn = this.options.still || !ms ? { from: to, to, ms: 1, at: 1 } : { from: this.light, to, ms, at: 0 }
  }
  /** The weather in the world's own colours, outdoors only. */
  private fallsIn(weather: PlaceWeather): readonly string[] | undefined { const f = this.kit?.kit.falls; return weather === 'snow' ? f?.snow : weather === 'leaves' ? f?.leaves : weather === 'petals' ? f?.petals : undefined }
  private dress(): void {
    this.falling.set(this.falling.kind, this.fallsIn(this.falling.kind))
    this.falling.shown = !!this.design?.around && !this.options.still
  }
  /** Who's here now. Whoever stays keeps her spot when it's still one. */
  async setPeople(people: readonly PlacePerson[]): Promise<void> {
    const { design, you } = this, mine = this.request
    if (!design || !you) return
    const { seated, left } = seatPeople(design, this.part, people.filter((p) => p.id !== you.id)), made = new Map<string, PlaceFigure>()
    await Promise.all([...seated.keys()].filter((id) => !this.people.has(id)).map(async (id) => { made.set(id, await this.figure(id)) }))
    if (this.gone || mine !== this.request) { for (const f of made.values()) f.dispose(); return }
    this.left = left
    for (const [id, body] of this.people) if (!seated.has(id)) { body.figure.root.removeFromParent(); body.figure.dispose(); this.people.delete(id) }
    // Nobody's put where you're standing.
    const here = tileAt(you.at)
    seated.forEach((spot, id) => {
      const had = this.people.get(id)
      if (spot.x === here.x && spot.z === here.z && had?.spot?.id !== spot.id) { this.left.push(id); had?.figure.root.removeFromParent(); (had?.figure ?? made.get(id))?.dispose(); this.people.delete(id); return }
      if (had && had.spot?.id === spot.id) return
      if (had) { this.people.delete(id); had.figure.root.removeFromParent() }
      this.stand(id, had?.figure ?? made.get(id)!, spot)
    })
    this.grid = placeGrid(design, [...this.people.values()].flatMap((b) => (b.spot ? [b.spot] : [])))
    if (this.going && this.going.walk.way.some((p) => !this.grid.walkable(...tuple(tileAt(p))))) this.halt()
    this.shadows = 2
  }
  /** Her figure, or a plain card when her picture can't be had: she's still here. */
  private figure(id: string): Promise<PlaceFigure> { return this.options.figures(id).catch(() => cardFigure(null)) }
  private stand(id: string, figure: PlaceFigure, spot: PlaceSpot): void {
    const faces = spot.faces ?? 'front', body: Body = { id, figure, at: middle(spot), faces, rests: faces, spot }
    this.people.set(id, body)
    this.crowd.add(figure.root)
    figure.root.position.set(body.at.x, groundAt(placeGrid(this.design!), body.at), body.at.z)
  }

  // --- Going somewhere. Each says whether you got there: anything else you do on the way ends it.

  /** To a point, or as near as you can get. */
  walkTo(want: Point): Promise<boolean> {
    if (!this.you) return Promise.resolve(false)
    const tile = tileAt(want), open = this.grid.walkable(tile.x, tile.z), direct = open ? wayTo(this.grid, this.you.at, tile) : null, near = direct ? tile : nearestTo(this.grid, tileAt(this.you.at), want)
    const way = direct ?? (near && wayTo(this.grid, this.you.at, near))
    return this.go(way, () => {})
  }
  /** Up to somebody. You look at each other, and then it's yours: `onTalk`. */
  walkToPerson(id: string): Promise<boolean> {
    const who = this.people.get(id), you = this.you
    if (!who?.spot || !you) return Promise.resolve(false)
    return this.go(wayBeside(this.grid, you.at, who.spot), () => {
      const dx = who.at.x - you.at.x, dz = who.at.z - you.at.z
      you.faces = facing(dx, dz, you.faces); who.faces = facing(-dx, -dz, who.faces)
      this.options.onTalk?.(id)
    })
  }
  /** Up to a door, and through it: `onDoor`. */
  walkToDoor(id: string): Promise<boolean> {
    const door = this.design?.doors.find((d) => d.id === id), you = this.you
    if (!door || !you) return Promise.resolve(false)
    const ways = doorTiles(door).map((t) => wayTo(this.grid, you.at, t)).filter((w) => !!w), long = (w: Point[]) => w.reduce((sum, p, i) => sum + Math.hypot(p.x - (w[i - 1] ?? you.at).x, p.z - (w[i - 1] ?? you.at).z), 0)
    return this.go(ways.sort((a, b) => long(a) - long(b))[0] ?? null, () => { you.faces = INTO[door.side]; this.options.onDoor?.(door) })
  }
  /** Where you're going no longer matters. */
  halt(): void { const was = this.going; this.going = null; was?.done(false) }
  private go(way: Point[] | null, then: () => void): Promise<boolean> {
    this.halt()
    if (!way || !this.you) return Promise.resolve(false)
    for (const b of this.people.values()) b.faces = b.rests
    return new Promise((done) => { this.going = { walk: new Walk(way, this.you!.at, this.you!.faces), then, done } })
  }

  /** A tap, in the canvas's own CSS pixels: somebody, a door, or the ground. */
  tap(x: number, y: number): { kind: 'person' | 'door'; id: string } | { kind: 'ground'; at: Point } | null {
    if (!this.design) return null
    let who: Body | null = null
    for (const b of this.people.values()) {
      const foot = this.project(b.at, 0), head = this.project(b.at, b.figure.height), tall = foot.y - head.y
      if (y <= foot.y + 6 && y >= head.y - 6 && Math.abs(x - foot.x) <= Math.max(22, tall * 0.3) && (!who || b.at.z > who.at.z)) who = b
    }
    if (who) { void this.walkToPerson(who.id); return { kind: 'person', id: who.id } }
    const at = this.groundUnder(x, y), t = at && tileAt(at)
    const door = this.design.doors.find((d) => this.panel(d, x, y) || (t && doorTiles(d).some((k) => k.x === t.x && k.z === t.z)))
    if (door) { void this.walkToDoor(door.id); return { kind: 'door', id: door.id } }
    if (!at) return null
    void this.walkTo(at)
    return { kind: 'ground', at }
  }
  /** Whether a tap is on a door that faces you: it stands up, at the back of its tiles. */
  private panel(d: PlaceDoor, x: number, y: number): boolean {
    if (d.side !== 'n') return false
    const foot = this.project({ x: d.x + (d.wide ?? 1) / 2, z: d.z + 0.02 }, 0), top = this.project({ x: d.x + (d.wide ?? 1) / 2, z: d.z + 0.02 }, 2.3), edge = this.project({ x: d.x + 0.1, z: d.z + 0.02 }, 0)
    return y <= foot.y && y >= top.y && Math.abs(x - foot.x) <= foot.x - edge.x
  }
  /** The ground a tap falls on, the highest first: a tap on a terrace isn't the ground behind it. */
  private groundUnder(x: number, y: number): Point | null {
    const c = this.options.canvas
    this.ray.setFromCamera(new Vector2((x / (c.clientWidth || 1)) * 2 - 1, 1 - (y / (c.clientHeight || 1)) * 2), this.core.camera)
    const { origin: o, direction: d } = this.ray.ray
    let flat: Point | null = null
    for (let level = 6; level >= 0; level--) {
      const k = (level * LEVEL - o.y) / d.y
      if (!(k > 0)) continue
      const p = { x: o.x + d.x * k, z: o.z + d.z * k }, t = tileAt(p)
      if (!level) flat = p
      if (this.grid.level(t.x, t.z) === level && this.grid.kind(t.x, t.z) !== 'void') return p
    }
    return flat
  }
  /** A point in the place, some way above its ground, on the canvas in CSS pixels. */
  project(p: Point, up: number): { x: number; y: number; shown: boolean } {
    const c = this.options.canvas, v = new Vector3(p.x, groundAt(this.grid, p) + up, p.z).project(this.core.camera)
    return { x: ((v.x + 1) / 2) * c.clientWidth, y: ((1 - v.y) / 2) * c.clientHeight, shown: Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.05 && v.z < 1 }
  }
  /** Where to lay a mark: over everybody you can talk to, over a door that faces you, and past one you leave by, clear of you. */
  marks(): PlaceMark[] {
    const you = this.you?.at
    if (!this.design || !you) return []
    const far = (p: Point) => Math.hypot(p.x - you.x, p.z - you.z)
    return [
      ...[...this.people.values()].map((b): PlaceMark => ({ kind: 'person', id: b.id, ...this.project(b.at, b.figure.height * 1.17 + 0.1), far: far(b.at) })),
      ...this.design.doors.map((d): PlaceMark => { const all = doorTiles(d).map(middle), at = { x: all.reduce((s, p) => s + p.x, 0) / all.length, z: all.reduce((s, p) => s + p.z, 0) / all.length + (d.side === 's' ? 1.7 : 0) }; return { kind: 'door', id: d.id, ...this.project(at, d.side === 'n' ? 2.75 : d.side === 's' ? 0 : 1), far: far(at) } }),
    ]
  }

  // --- Drawing.

  /** One frame. `start` calls it; a test or a capture can too. */
  frame(ms: number): void {
    const s = Math.min(0.05, ms / 1000), { you, going, turn } = this
    this.clock += s
    if (going && you) {
      going.walk.step(s)
      you.at = going.walk.at; you.faces = going.walk.faces
      if (going.walk.there) { this.going = null; going.then(); going.done(true) }
      this.shadows = 2
    }
    if (you) you.figure.update(s * (going?.walk.hurries ? 1.5 : 1), you.faces, !!going)
    for (const b of this.people.values()) b.figure.update(s, b.faces, false)
    if (you) you.figure.root.position.set(you.at.x, groundAt(this.grid, you.at), you.at.z)
    if (turn) {
      turn.at = Math.min(1, turn.at + ms / turn.ms)
      this.light = mixLight(turn.from, turn.to, turn.at)
      this.core.relight(this.light)
      this.core.apply(this.light)
      if (turn.at >= 1) this.turn = null
      this.shadows = 2
    }
    this.dim()
    this.follow(this.options.still ? 1 : 1 - Math.exp(-s * 5))
    this.falling.step(this.clock, s, this.core.target)
    this.core.resize()
    this.core.frame(s)
    this.core.renderer.shadowMap.needsUpdate = this.shadows-- > 0
    this.core.render()
    this.options.onDraw?.()
  }
  /** The camera, the sun and the hole in the wall all stay with you. */
  private follow(k: number): void {
    const { core, you, design } = this
    if (!you || !design || !this.light) return
    const y = groundAt(this.grid, you.at), half = Math.tan((PLACE_VIEW.fov * Math.PI) / 360) * PLACE_VIEW.distance, aspect = core.camera.aspect || 1, wide = Math.min(half * aspect * 0.72, this.grid.w / 2), deep = Math.min(half * 0.8, this.grid.d / 2)
    this.eye.set(clamp(you.at.x, wide, this.grid.w - wide), y + LOOK_UP, clamp(you.at.z, deep, this.grid.d - deep * 0.6))
    core.target.lerp(this.eye, k)
    core.placeCamera()
    // The sun moves by whole texels of its shadow, so shadows don't crawl as you walk.
    const { from, box } = this.light.key, texel = (box * 2) / core.life.shadowMap, tx = Math.round(core.target.x / texel) * texel, tz = Math.round(core.target.z / texel) * texel
    core.key.target.position.set(tx, 0, tz)
    core.key.position.set(tx + from[0], from[1], tz + from[2])
    core.key.target.updateMatrixWorld()
    core.camera.updateMatrixWorld()
    const c = core.renderer.domElement, at = this.project(you.at, 0), away = new Vector3(you.at.x, y + 1, you.at.z).distanceTo(core.camera.position) * Math.cos((this.offAxis(you.at) * Math.PI) / 180)
    const px = c.width / (c.clientWidth || 1)
    SEE_AT.value.set(at.x * px, c.height - at.y * px, away - 1.2, c.height * 0.25)
  }
  /** Degrees between the middle of the view and somebody: depth on the screen is along the view, not along the line to her. */
  private offAxis(p: Point): number {
    const { camera, target } = this.core, a = new Vector3().subVectors(target, camera.position).normalize(), b = new Vector3(p.x, groundAt(this.grid, p) + 1, p.z).sub(camera.position).normalize()
    return (Math.acos(Math.min(1, a.dot(b))) * 180) / Math.PI
  }
  /** Windows and lamps for the light, and the nearest few really shining. */
  private dim(): void {
    const { light, built, kit, you } = this
    if (!light || !built || !kit || !you) return
    kit.kit.lamps(light.lamps)
    for (const b of [you, ...this.people.values()]) b.figure.lift?.(0.1 + 0.3 * light.lamps)
    RIM.strength.value = light.rim.strength
    const near = [...built.lamps].sort((a, b) => a.at.distanceToSquared(this.core.target) - b.at.distanceToSquared(this.core.target))
    this.lamps.forEach((l, i) => { const at = near[i]; l.intensity = at ? at.power * light.lamps : 0; if (at) { l.position.copy(at.at); l.color.set(at.colour); l.distance = at.reach } })
    for (const o of built.extras) o.visible = this.keeper.tier !== 'saver'
  }

  start(): void {
    if (this.raf || this.gone) return
    this.last = 0
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick)
      if (!this.pacer.shouldDraw(now)) return
      const ms = this.last ? now - this.last : 16
      this.last = now
      this.core.recorder.push(ms)
      const lower = this.keeper.push(ms)
      if (lower) { this.core.useTier(lower); this.core.apply(this.light ?? undefined); if (lower === 'saver') this.pacer.setFps(SAVER_FPS); this.shadows = 2; this.options.onTier?.(lower) }
      this.frame(ms)
    }
    this.raf = requestAnimationFrame(tick)
  }
  stop(): void { cancelAnimationFrame(this.raf); this.raf = 0 }

  /** What the place costs now, against the budget for a mid-range phone. */
  cost(): { calls: number; triangles: number; gpuMB: number; meshes: number; fps: number; ms95: number; tier: TierName; over: string[] } {
    const { calls, triangles, gpu } = this.core.stats(), run = this.core.recorder.summary(), cost = { calls, triangles, gpuMB: gpu.totalMB, ...(run.frames > 60 && { frameMs: run.msP95 }) }
    return { calls, triangles, gpuMB: gpu.totalMB, meshes: this.built?.meshes ?? 0, fps: run.fps, ms95: run.msP95, tier: this.keeper.tier, over: overBudget(cost) }
  }

  dispose(): void {
    if (this.gone) return
    this.gone = true
    this.stop(); this.halt()
    for (const b of [...this.people.values(), ...(this.you ? [this.you] : [])]) b.figure.dispose()
    this.people.clear()
    SEE_AT.value.set(0, 0, 0, 0)
    this.core.dispose()
    this.falling.dispose()
    this.built?.dispose()
    this.kit?.kit.dispose()
  }
}
const tuple = (t: Tile): [number, number] => [t.x, t.z]
/** A kit is asked for again for another kit, another biome, or another season. */
const kitKey = (design: PlaceDesign, season: Season | undefined): string => [design.kit, design.biome ?? '', season ?? ''].join('/')

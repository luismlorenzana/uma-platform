// Weather in a place you walk: snow, rain, autumn's leaves and spring's petals, falling about you as you go. It's the stage's petals
// layer, so the saver tier leaves it out with the rest of the life layers. What falls is the world's own: a burning planet's snow is ash.
import { BufferAttribute, BufferGeometry, Color, Group, LineBasicMaterial, LineSegments, NormalBlending, Points, PointsMaterial, type Vector3 } from 'three'
import { pixelTex, seeded } from '../look/props.js'
import type { Season } from './palette.js'

export const PLACE_WEATHERS = ['clear', 'rain', 'snow', 'leaves', 'petals'] as const
export type PlaceWeather = (typeof PLACE_WEATHERS)[number]
/** The sky of a day as uma-life's `weatherOn` gives it. */
export type SkyWeather = 'fair' | 'rain' | 'wind' | 'heat' | 'snow'

/** What falls on a day of Life's weather in a season. Rain and snow fall as they are; a fair or windy spring day has petals on the air,
 * and a fair or windy autumn one has leaves; summer's wind takes leaves too, and winter's carries snow. Heat and the rest are clear. */
export function weatherFor(sky: SkyWeather | (string & {}), season?: Season): PlaceWeather {
  if (sky === 'rain') return 'rain'
  if (sky === 'snow') return 'snow'
  if (sky === 'fair') return season === 'spring' ? 'petals' : season === 'autumn' ? 'leaves' : 'clear'
  if (sky === 'wind') return season === 'spring' ? 'petals' : season === 'winter' ? 'snow' : 'leaves'
  return 'clear'
}

/** How each falls: how many about you, metres a second down, the wind across, how much each sways, how big it is (a raindrop's streak
 * in metres; a point's size as three.js takes it), and its colours. */
export const WEATHER: Readonly<Record<Exclude<PlaceWeather, 'clear'>, { count: number; fall: number; wind: number; sway: number; size: number; opacity: number; colours: readonly string[] }>> = {
  rain: { count: 520, fall: 13, wind: 1.6, sway: 0, size: 0.5, opacity: 0.5, colours: ['#b8cce0'] },
  snow: { count: 700, fall: 0.9, wind: 0.35, sway: 0.5, size: 0.5, opacity: 0.9, colours: ['#e4ecf2', '#f6f9fb', '#d6e0ea'] },
  leaves: { count: 150, fall: 0.75, wind: 0.9, sway: 1.1, size: 0.75, opacity: 1, colours: ['#9a3e1c', '#c0602a', '#d88a30', '#e6b444'] },
  petals: { count: 200, fall: 0.45, wind: 0.7, sway: 0.8, size: 0.6, opacity: 0.95, colours: ['#f4b8c8', '#ffffff', '#f2d0dc', '#e8708a'] },
}
/** The room it falls in, about the middle of the view. */
const BOX = { w: 36, h: 13, d: 30 }

/** The weather layer: give it a kind, and step it each frame about where you're looking. */
export class WeatherLayer {
  /** The life layer: the tier shows or hides this. */
  readonly root = new Group()
  private falling: Points | LineSegments | null = null
  private now: PlaceWeather = 'clear'
  private colours: readonly string[] = []
  private speed: number[] = []
  private on = true

  constructor() { this.root.name = 'weather' }
  get kind(): PlaceWeather { return this.now }
  /** What's falling, or nothing at all: indoors, or when nothing may move by itself. */
  get falls(): boolean { return !!this.falling?.visible }
  /** Whether it may fall here at all. */
  set shown(on: boolean) { this.on = on; if (this.falling) this.falling.visible = on }

  /** Another weather, in its world's colours. The same again changes nothing. */
  set(kind: PlaceWeather, colours?: readonly string[]): void {
    const how = kind === 'clear' ? null : WEATHER[kind], want = how ? (colours?.length ? colours : how.colours) : []
    if (kind === this.now && want.join() === this.colours.join()) return
    this.clear()
    this.now = kind; this.colours = want
    if (!how) return
    const rnd = seeded(kind.length * 131 + 7), n = how.count, rain = kind === 'rain', pos = new Float32Array(n * (rain ? 6 : 3)), tint = new Float32Array(n * 3), c = new Color()
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * BOX.w, y = rnd() * BOX.h, z = (rnd() - 0.5) * BOX.d
      if (rain) pos.set([x, y, z, x - how.wind * 0.04, y - how.size, z], i * 6)
      else pos.set([x, y, z], i * 3)
      c.set(want[i % want.length]!); tint.set([c.r, c.g, c.b], i * 3)
      this.speed.push(0.75 + rnd() * 0.5)
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    if (rain) {
      this.falling = new LineSegments(geo, new LineBasicMaterial({ color: want[0], transparent: true, opacity: how.opacity, depthWrite: false }))
    } else {
      geo.setAttribute('color', new BufferAttribute(tint, 3))
      // A snowflake is round, and a leaf or a petal a little long.
      const dot = pixelTex((g) => { g.fillStyle = '#ffffff'; if (kind === 'snow') { g.fillRect(2, 1, 4, 6); g.fillRect(1, 2, 6, 4) } else { g.fillRect(1, 3, 6, 3); g.fillRect(2, 2, 3, 1) } }, 8, 8)
      this.falling = new Points(geo, new PointsMaterial({ size: how.size, map: dot, vertexColors: true, transparent: true, opacity: how.opacity, alphaTest: 0.3, depthWrite: false, blending: NormalBlending }))
    }
    this.falling.frustumCulled = false
    this.falling.renderOrder = 3
    this.falling.visible = this.on
    this.root.add(this.falling)
  }

  /** One frame: everything falls and drifts, and whatever leaves the room comes back in on the other side of it, about `around`. */
  step(t: number, dt: number, around: Vector3): void {
    const f = this.falling, how = this.now === 'clear' ? null : WEATHER[this.now]
    // Nothing to work out for what isn't drawn: indoors, `still`, or the saver tier.
    if (!f || !how || !f.visible || !this.root.visible) return
    const a = f.geometry.getAttribute('position') as BufferAttribute, rain = this.now === 'rain', per = rain ? 2 : 1, floor = around.y - 2
    for (let i = 0; i < a.count / per; i++) {
      const k = i * per, s = this.speed[i]!, sway = how.sway * Math.sin(t * (0.8 + s) + i * 1.7)
      let x = a.getX(k) + dt * (how.wind + sway), y = a.getY(k) - dt * how.fall * s, z = a.getZ(k) + dt * how.sway * 0.5 * Math.cos(t * 0.9 + i)
      if (y < floor) y += BOX.h
      if (y > floor + BOX.h) y -= BOX.h
      x = around.x + wrap(x - around.x, BOX.w); z = around.z + wrap(z - around.z, BOX.d)
      a.setXYZ(k, x, y, z)
      if (rain) a.setXYZ(k + 1, x - how.wind * 0.04, y - how.size, z)
    }
    a.needsUpdate = true
  }

  private clear(): void {
    if (!this.falling) return
    this.falling.removeFromParent()
    this.falling.geometry.dispose()
    const m = this.falling.material as PointsMaterial
    m.map?.dispose(); m.dispose()
    this.falling = null; this.speed = []
  }
  dispose(): void { this.clear(); this.now = 'clear'; this.colours = [] }
}
/** Into the room's width again, about its middle. */
const wrap = (v: number, size: number): number => ((((v + size / 2) % size) + size) % size) - size / 2

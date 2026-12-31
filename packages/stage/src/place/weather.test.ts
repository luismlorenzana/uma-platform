// @vitest-environment jsdom
// What falls about you as you walk: built from points and lines, no WebGL needed to see it's right.
import { LineSegments, Points, Vector3, type BufferAttribute } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WEATHER, WeatherLayer } from './weather.js'

afterEach(() => vi.restoreAllMocks())
/** A 2D canvas that draws nothing, for what's painted in code. */
const paint = () => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => (kind === '2d' ? new Proxy({}, { get: () => () => ({}), set: () => true }) : null)) as never)
const what = (w: WeatherLayer) => w.root.children[0] as Points | LineSegments | undefined

describe('the weather layer', () => {
  it('is snow, rain, leaves or petals, and nothing when it’s clear', () => {
    paint()
    const w = new WeatherLayer()
    w.set('snow')
    expect(what(w)).toBeInstanceOf(Points)
    expect(what(w)!.geometry.getAttribute('position').count).toBe(WEATHER.snow.count)
    const snow = what(w)
    w.set('snow')
    expect(what(w)).toBe(snow)
    w.set('rain')
    expect(what(w)).toBeInstanceOf(LineSegments)
    expect(what(w)!.geometry.getAttribute('position').count).toBe(WEATHER.rain.count * 2)
    for (const kind of ['leaves', 'petals'] as const) { w.set(kind); expect([w.kind, what(w)?.geometry.getAttribute('position').count]).toEqual([kind, WEATHER[kind].count]) }
    w.set('clear')
    expect([w.kind, w.root.children.length, w.falls]).toEqual(['clear', 0, false])
    w.dispose()
  })
  it('falls in its world’s own colours', () => {
    paint()
    const w = new WeatherLayer()
    w.set('snow', ['#8e8682'])
    const c = what(w)!.geometry.getAttribute('color') as BufferAttribute
    expect([c.getX(0), c.getY(0), c.getZ(0)].map((v) => Math.round(v * 100))).toEqual([27, 24, 22])
    const ash = what(w)
    w.set('snow')
    expect(what(w)).not.toBe(ash)
    w.dispose()
  })
  it('falls and drifts, and stays about you however far you go', () => {
    paint()
    const w = new WeatherLayer(), there = new Vector3(120, 1, -80)
    for (const kind of ['snow', 'rain', 'leaves'] as const) {
      w.set(kind)
      const a = what(w)!.geometry.getAttribute('position') as BufferAttribute, top = a.getY(0)
      w.step(0, 0.05, new Vector3(0, 1, 0))
      expect(a.getY(0), kind).toBeLessThan(top)
      for (let i = 0; i < 200; i++) w.step(i * 0.05, 0.05, there)
      for (let i = 0; i < a.count; i++) {
        expect(Math.abs(a.getX(i) - there.x), kind).toBeLessThanOrEqual(19)
        expect(Math.abs(a.getZ(i) - there.z), kind).toBeLessThanOrEqual(16)
        expect(a.getY(i), kind).toBeGreaterThanOrEqual(there.y - 3)
      }
    }
    w.dispose()
  })
  it('is hidden where it may not fall, and comes back when it may', () => {
    paint()
    const w = new WeatherLayer()
    w.set('rain')
    expect(w.falls).toBe(true)
    w.shown = false
    expect(w.falls).toBe(false)
    w.set('snow')
    expect(w.falls).toBe(false)
    w.shown = true
    expect(w.falls).toBe(true)
    // On the saver tier the stage hides the whole layer, and nothing is worked out for it.
    const a = what(w)!.geometry.getAttribute('position') as BufferAttribute, y = a.getY(0)
    w.root.visible = false
    w.step(0, 0.05, new Vector3())
    expect(a.getY(0)).toBe(y)
    w.dispose()
  })
})
